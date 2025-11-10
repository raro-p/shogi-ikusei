// 将棋プレイヤー育成ゲーム - JavaScript

let sessionId = null;
let currentStats = null;

// API設定
const API_BASE = 'http://localhost:5000/api';

// 棋士履歴の管理
function savePlayerHistory(playerData) {
    let history = JSON.parse(localStorage.getItem('shogiPlayerHistory') || '[]');
    
    // 新しい棋士データを追加
    const historyEntry = {
        id: Date.now(),
        name: playerData.name,
        strategy_type: playerData.strategy_type,
        stats: playerData.stats,
        overallRating: playerData.overallRating,
        completedAt: new Date().toLocaleString('ja-JP')
    };
    
    history.unshift(historyEntry); // 先頭に追加
    
    // 最大20件まで保存
    if (history.length > 20) {
        history = history.slice(0, 20);
    }
    
    localStorage.setItem('shogiPlayerHistory', JSON.stringify(history));
}

function loadPlayerHistory() {
    return JSON.parse(localStorage.getItem('shogiPlayerHistory') || '[]');
}

function deletePlayerHistory(id) {
    let history = loadPlayerHistory();
    history = history.filter(entry => entry.id !== id);
    localStorage.setItem('shogiPlayerHistory', JSON.stringify(history));
    displayPlayerHistory();
}

// ゲーム開始
async function startGame() {
    const playerName = document.getElementById('player-name').value || '新人棋士';
    console.log('Starting game with name:', playerName);
    
    try {
        const response = await fetch(`${API_BASE}/start`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name: playerName })
        });
        
        const data = await response.json();
        console.log('Start game response:', data);
        
        if (data.success) {
            sessionId = data.session_id;
            currentStats = data.stats;
            console.log('Session ID set to:', sessionId);
            showScreen('game-screen');
            updateUI(data.stats);
            showMessage('育成を開始しました！目指せS級棋士！', 'success');
        } else {
            console.error('Failed to start game:', data);
            alert('ゲームの開始に失敗しました: ' + (data.message || '不明なエラー'));
        }
    } catch (error) {
        console.error('Error starting game:', error);
        alert('ゲームの開始に失敗しました。サーバーが起動しているか確認してください。\n\nエラー: ' + error.message);
    }
}

// アクション実行
async function performAction(action) {
    console.log('performAction called:', action);
    console.log('sessionId:', sessionId);
    
    if (!sessionId) {
        showMessage('⚠️ セッションが見つかりません。ページを再読み込みしてください。', 'error');
        console.error('No session ID');
        return;
    }
    
    // ボタンを一時的に無効化
    const actionButtons = document.querySelectorAll('.action-btn');
    actionButtons.forEach(btn => btn.disabled = true);
    
    try {
        console.log('Sending request to:', `${API_BASE}/train`);
        const response = await fetch(`${API_BASE}/train`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                session_id: sessionId,
                action: action
            })
        });
        
        console.log('Response status:', response.status);
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.success) {
            currentStats = data.current_stats;
            updateUI(data.current_stats);
            
            let resultMessage = data.message;
            if (data.results && data.results.length > 0) {
                resultMessage += '<br>' + data.results.join(', ');
            }
            
            showMessage(resultMessage, 'success');
            
            // ランダムイベントが発生した場合
            if (data.event) {
                setTimeout(() => {
                    showEventMessage(data.event);
                    updateUI(data.current_stats); // イベント後の能力値を再表示
                }, 600);
            }
            
            // 育成完了チェック
            if (data.current_stats.is_finished) {
                setTimeout(() => showResultScreen(), 1500);
            }
        } else {
            showMessage(data.message || 'エラーが発生しました', 'error');
        }
    } catch (error) {
        console.error('Error performing action:', error);
        showMessage('❌ アクションの実行に失敗しました: ' + error.message, 'error');
    } finally {
        // ボタンを再度有効化
        actionButtons.forEach(btn => btn.disabled = false);
    }
}

// UI更新
function updateUI(stats) {
    // プレイヤー名
    document.getElementById('player-name-display').textContent = stats.name;
    
    // 戦法バッジ
    const strategyBadge = document.getElementById('strategy-badge');
    strategyBadge.textContent = stats.strategy_type;
    strategyBadge.className = 'strategy-badge strategy-' + stats.strategy_type;
    
    // ターン情報
    document.getElementById('current-turn').textContent = stats.turn;
    document.getElementById('max-turns').textContent = stats.max_turns;
    
    // スタミナ
    const staminaPercent = (stats.stamina / stats.max_stamina) * 100;
    const staminaFill = document.getElementById('stamina-fill');
    staminaFill.style.width = staminaPercent + '%';
    document.getElementById('stamina-value').textContent = `${stats.stamina}/${stats.max_stamina}`;
    
    // スタミナの色変更
    staminaFill.className = 'stamina-fill';
    if (staminaPercent <= 20) {
        staminaFill.classList.add('critical');
    } else if (staminaPercent <= 50) {
        staminaFill.classList.add('low');
    }
    
    // 各能力値を更新
    const statMap = {
        'joseki_power': 'joseki',
        'chuban_power': 'chuban',
        'shuban_power': 'shuban',
        'clutch': 'clutch',
        'tsume': 'tsume'
    };
    
    for (const [key, prefix] of Object.entries(statMap)) {
        const stat = stats.stats[key];
        const percent = (stat.value / 100) * 100;
        
        // バー更新
        document.getElementById(`${prefix}-fill`).style.width = percent + '%';
        
        // 値更新
        document.getElementById(`${prefix}-value`).textContent = stat.value;
        
        // ランクバッジ更新
        const rankBadge = document.getElementById(`${prefix}-rank`);
        rankBadge.textContent = stat.rank;
        rankBadge.className = 'rank-badge rank-' + stat.rank;
    }
    
    // 総合評価を更新
    updateOverallRating();
    
    // アクションボタンの有効/無効
    const actionButtons = document.querySelectorAll('.action-btn');
    actionButtons.forEach(btn => {
        btn.disabled = stats.is_finished;
    });
}

// 総合評価を更新
async function updateOverallRating() {
    if (!sessionId) return;
    
    try {
        const response = await fetch(`${API_BASE}/stats?session_id=${sessionId}`);
        const data = await response.json();
        
        if (data.success) {
            const badge = document.getElementById('overall-rating');
            badge.textContent = data.overall_rating;
            badge.className = 'rank-badge rank-' + data.overall_rating;
        }
    } catch (error) {
        console.error('Error updating overall rating:', error);
    }
}

// メッセージ表示
function showMessage(message, type = 'info') {
    const messageArea = document.getElementById('message-area');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = message;
    
    messageArea.insertBefore(messageDiv, messageArea.firstChild);
    
    // 古いメッセージを削除（最大5件まで）
    while (messageArea.children.length > 5) {
        messageArea.removeChild(messageArea.lastChild);
    }
}

// イベントメッセージ表示（特別なスタイル）
function showEventMessage(event) {
    const messageArea = document.getElementById('message-area');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message event-message';
    
    let effectsHtml = '';
    if (event.effects && event.effects.length > 0) {
        effectsHtml = '<div class="event-effects">' + event.effects.join(', ') + '</div>';
    }
    
    messageDiv.innerHTML = `
        <div class="event-title">✨ イベント発生！</div>
        <div class="event-content">${event.message}</div>
        ${effectsHtml}
    `;
    
    messageArea.insertBefore(messageDiv, messageArea.firstChild);
    
    // アニメーション効果
    messageDiv.style.animation = 'eventPulse 0.5s ease';
    
    // 古いメッセージを削除（最大5件まで）
    while (messageArea.children.length > 5) {
        messageArea.removeChild(messageArea.lastChild);
    }
}

// 画面切り替え
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

// 結果画面を表示
async function showResultScreen() {
    if (!sessionId) return;
    
    try {
        const response = await fetch(`${API_BASE}/stats?session_id=${sessionId}`);
        const data = await response.json();
        
        if (data.success) {
            const stats = data.stats;
            
            // 最終的な名前
            document.getElementById('final-player-name').textContent = stats.name;
            
            // 戦法バッジ
            const finalStrategyBadge = document.getElementById('final-strategy-badge');
            finalStrategyBadge.textContent = stats.strategy_type;
            finalStrategyBadge.className = 'strategy-badge strategy-' + stats.strategy_type;
            
            // 総合評価
            const finalRatingBadge = document.getElementById('final-rating');
            finalRatingBadge.textContent = data.overall_rating;
            finalRatingBadge.className = 'rank-badge-large rank-' + data.overall_rating;
            
            // 最終能力値
            const finalStatsGrid = document.getElementById('final-stats');
            finalStatsGrid.innerHTML = '';
            
            const statLabels = {
                'joseki_power': '序盤力',
                'chuban_power': '中盤力',
                'shuban_power': '終盤力',
                'clutch': '勝負強さ',
                'tsume': '詰め'
            };
            
            for (const [key, label] of Object.entries(statLabels)) {
                const stat = stats.stats[key];
                const statDiv = document.createElement('div');
                statDiv.className = 'final-stat-item';
                statDiv.innerHTML = `
                    <strong>${label}</strong>
                    <div>${stat.rank} (${stat.value})</div>
                `;
                finalStatsGrid.appendChild(statDiv);
            }
            
            // 棋士データを履歴に保存
            savePlayerHistory({
                name: stats.name,
                strategy_type: stats.strategy_type,
                stats: stats.stats,
                overallRating: data.overall_rating
            });
            
            showScreen('result-screen');
        }
    } catch (error) {
        console.error('Error showing result screen:', error);
    }
}

// 棋士履歴を表示
function displayPlayerHistory() {
    const history = loadPlayerHistory();
    const historyContainer = document.getElementById('player-history');
    
    if (!historyContainer) return;
    
    if (history.length === 0) {
        historyContainer.innerHTML = '<p class="no-history">まだ育成した棋士がいません</p>';
        return;
    }
    
    historyContainer.innerHTML = history.map(entry => `
        <div class="history-card">
            <div class="history-header">
                <div>
                    <h3>${entry.name}</h3>
                    ${entry.strategy_type ? `<span class="strategy-badge strategy-${entry.strategy_type}">${entry.strategy_type}</span>` : ''}
                </div>
                <span class="rank-badge rank-${entry.overallRating}">${entry.overallRating}</span>
            </div>
            <div class="history-stats">
                <div class="history-stat">
                    <span>序盤力</span>
                    <span class="rank-badge rank-${entry.stats.joseki_power.rank}">${entry.stats.joseki_power.rank}</span>
                </div>
                <div class="history-stat">
                    <span>中盤力</span>
                    <span class="rank-badge rank-${entry.stats.chuban_power.rank}">${entry.stats.chuban_power.rank}</span>
                </div>
                <div class="history-stat">
                    <span>終盤力</span>
                    <span class="rank-badge rank-${entry.stats.shuban_power.rank}">${entry.stats.shuban_power.rank}</span>
                </div>
                <div class="history-stat">
                    <span>勝負強さ</span>
                    <span class="rank-badge rank-${entry.stats.clutch.rank}">${entry.stats.clutch.rank}</span>
                </div>
                <div class="history-stat">
                    <span>詰め</span>
                    <span class="rank-badge rank-${entry.stats.tsume.rank}">${entry.stats.tsume.rank}</span>
                </div>
            </div>
            <div class="history-footer">
                <span class="history-date">${entry.completedAt}</span>
                <button class="btn-delete" onclick="deletePlayerHistory(${entry.id})">削除</button>
            </div>
        </div>
    `).join('');
}

// エンターキーでゲーム開始、履歴表示
document.addEventListener('DOMContentLoaded', () => {
    const playerNameInput = document.getElementById('player-name');
    if (playerNameInput) {
        playerNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                startGame();
            }
        });
    }
    
    // 履歴を表示
    displayPlayerHistory();
});

