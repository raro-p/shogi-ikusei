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
    
    // プロモード：ボーナス能力値のチェックボックス制限
    const bonusCheckboxes = document.querySelectorAll('input[name="bonus-stat"]');
    bonusCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const checked = document.querySelectorAll('input[name="bonus-stat"]:checked');
            if (checked.length > 2) {
                this.checked = false;
                alert('ボーナス能力値は2つまで選択できます');
            }
        });
    });
});

// ========== プロモード用関数 ==========

let proSessionId = null;
let proCurrentStats = null;

// モード選択
function selectMode(mode) {
    if (mode === 'training') {
        showScreen('start-screen');
    } else if (mode === 'pro') {
        showScreen('pro-setup-screen');
    }
}

function showModeSelect() {
    showScreen('mode-select-screen');
}

// プロモード開始
async function startProGame() {
    const playerName = document.getElementById('pro-player-name').value || '新人棋士';
    const strategyType = document.querySelector('input[name="strategy"]:checked').value;
    const bonusStats = Array.from(document.querySelectorAll('input[name="bonus-stat"]:checked')).map(cb => cb.value);
    
    if (bonusStats.length !== 2) {
        alert('ボーナス能力値を2つ選択してください');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/pro/start`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                name: playerName,
                strategy_type: strategyType,
                bonus_stats: bonusStats
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            proSessionId = data.session_id;
            proCurrentStats = data.stats;
            showScreen('pro-game-screen');
            updateProUI(data.stats);
            showProMessage('プロモードを開始しました！11歳の春から始まります。', 'success');
        } else {
            alert('ゲームの開始に失敗しました: ' + (data.message || '不明なエラー'));
        }
    } catch (error) {
        console.error('Error starting pro game:', error);
        alert('ゲームの開始に失敗しました。サーバーが起動しているか確認してください。\n\nエラー: ' + error.message);
    }
}

// プロモードアクション実行
async function performProAction(action) {
    if (!proSessionId) {
        showProMessage('⚠️ セッションが見つかりません。ページを再読み込みしてください。', 'error');
        return;
    }
    
    const actionButtons = document.querySelectorAll('#pro-game-screen .action-btn');
    actionButtons.forEach(btn => btn.disabled = true);
    
    try {
        const response = await fetch(`${API_BASE}/pro/train`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                session_id: proSessionId,
                action: action
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            proCurrentStats = data.current_stats;
            updateProUI(data.current_stats);
            
            let resultMessage = data.message;
            if (data.results && data.results.length > 0) {
                resultMessage += '<br>' + data.results.join(', ');
            }
            
            showProMessage(resultMessage, 'success');
            
            // イベントが発生した場合
            if (data.event) {
                setTimeout(() => {
                    showProEventMessage(data.event);
                    updateProUI(data.current_stats);
                }, 600);
            }
            
            // ゲームオーバーまたはクリアチェック
            if (data.current_stats.game_over || data.current_stats.cleared) {
                setTimeout(() => showProResultScreen(), 1500);
            }
        } else {
            showProMessage(data.message || 'エラーが発生しました', 'error');
        }
    } catch (error) {
        console.error('Error performing pro action:', error);
        showProMessage('❌ アクションの実行に失敗しました: ' + error.message, 'error');
    } finally {
        actionButtons.forEach(btn => btn.disabled = false);
    }
}

// プロモードUI更新
function updateProUI(stats) {
    // プレイヤー名
    document.getElementById('pro-player-name-display').textContent = stats.name;
    
    // 戦法バッジ
    const strategyBadge = document.getElementById('pro-strategy-badge');
    strategyBadge.textContent = stats.strategy_type;
    strategyBadge.className = 'strategy-badge strategy-' + stats.strategy_type;
    
    // 年齢・季節
    document.getElementById('pro-age-season-display').textContent = stats.age_season_display;
    
    // モード表示
    const modeDisplay = document.getElementById('pro-mode-display');
    if (stats.mode === 'amateur') {
        modeDisplay.textContent = 'アマチュア時代';
        modeDisplay.className = 'mode-badge mode-amateur';
    } else if (stats.mode === 'shoreikai') {
        modeDisplay.textContent = '奨励会時代';
        modeDisplay.className = 'mode-badge mode-shoreikai';
    } else if (stats.mode === 'sandan') {
        modeDisplay.textContent = '三段時代';
        modeDisplay.className = 'mode-badge mode-sandan';
    }
    
    // 級位・段位
    if (stats.shoreikai_entry) {
        document.getElementById('pro-rank').textContent = stats.rank;
        document.getElementById('pro-rank-display').style.display = 'block';
    } else {
        document.getElementById('pro-rank-display').style.display = 'none';
    }
    
    // スタミナ
    const staminaPercent = (stats.stamina / stats.max_stamina) * 100;
    const staminaFill = document.getElementById('pro-stamina-fill');
    staminaFill.style.width = staminaPercent + '%';
    document.getElementById('pro-stamina-value').textContent = `${stats.stamina}/${stats.max_stamina}`;
    
    staminaFill.className = 'stamina-fill';
    if (staminaPercent <= 20) {
        staminaFill.classList.add('critical');
    } else if (staminaPercent <= 50) {
        staminaFill.classList.add('low');
    }
    
    // 能力値更新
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
        
        document.getElementById(`pro-${prefix}-fill`).style.width = percent + '%';
        document.getElementById(`pro-${prefix}-value`).textContent = stat.value;
        
        const rankBadge = document.getElementById(`pro-${prefix}-rank`);
        rankBadge.textContent = stat.rank;
        rankBadge.className = 'rank-badge rank-' + stat.rank;
    }
    
    // ボタンの有効/無効
    const actionButtons = document.querySelectorAll('#pro-game-screen .action-btn');
    actionButtons.forEach(btn => {
        btn.disabled = stats.game_over || stats.cleared;
    });
}

// プロモードメッセージ表示
function showProMessage(message, type = 'info') {
    const messageArea = document.getElementById('pro-message-area');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = message;
    
    messageArea.insertBefore(messageDiv, messageArea.firstChild);
    
    while (messageArea.children.length > 5) {
        messageArea.removeChild(messageArea.lastChild);
    }
}

// プロモードイベントメッセージ表示
function showProEventMessage(event) {
    const messageArea = document.getElementById('pro-message-area');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message event-message';
    
    let effectsHtml = '';
    if (event.effects && event.effects.length > 0) {
        effectsHtml = '<div class="event-effects">' + event.effects.join(', ') + '</div>';
    }
    
    messageDiv.innerHTML = `
        <div class="event-title">✨ ${event.name}</div>
        <div class="event-content">${event.message}</div>
        ${effectsHtml}
    `;
    
    messageArea.insertBefore(messageDiv, messageArea.firstChild);
    messageDiv.style.animation = 'eventPulse 0.5s ease';
    
    while (messageArea.children.length > 5) {
        messageArea.removeChild(messageArea.lastChild);
    }
}

// プロモード結果画面表示
async function showProResultScreen() {
    if (!proSessionId) return;
    
    try {
        const response = await fetch(`${API_BASE}/pro/stats?session_id=${proSessionId}`);
        const data = await response.json();
        
        if (data.success) {
            const stats = data.stats;
            
            document.getElementById('pro-final-player-name').textContent = stats.name;
            
            const finalStrategyBadge = document.getElementById('pro-final-strategy-badge');
            finalStrategyBadge.textContent = stats.strategy_type;
            finalStrategyBadge.className = 'strategy-badge strategy-' + stats.strategy_type;
            
            const resultTitle = document.getElementById('pro-result-title');
            const resultMessage = document.getElementById('pro-result-message');
            
            if (stats.cleared) {
                resultTitle.textContent = '🏆 プロ入り達成！';
                resultMessage.innerHTML = `
                    <p>おめでとうございます！${stats.name}はプロ棋士になりました！</p>
                    <p>最終年齢: ${stats.age}歳 ${stats.season}</p>
                    <p>最終級位・段位: ${stats.rank}</p>
                `;
            } else if (stats.game_over) {
                resultTitle.textContent = '💔 ゲームオーバー';
                resultMessage.innerHTML = `
                    <p>${stats.game_over_reason || 'ゲームオーバー'}</p>
                    <p>最終年齢: ${stats.age}歳 ${stats.season}</p>
                    <p>最終級位・段位: ${stats.rank || '-'}</p>
                `;
            }
            
            // 最終能力値
            const finalStatsGrid = document.getElementById('pro-final-stats');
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
            
            showScreen('pro-result-screen');
        }
    } catch (error) {
        console.error('Error showing pro result screen:', error);
    }
}

