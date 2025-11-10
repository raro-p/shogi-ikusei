// ゲーム状態管理
let gameState = {
    player: null,
    actions: {}
};

// 画面遷移
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

// ゲーム開始
document.getElementById('start-btn').addEventListener('click', async () => {
    const playerName = document.getElementById('player-name').value || '新人棋士';
    
    try {
        const response = await fetch('/api/start', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name: playerName })
        });
        
        const data = await response.json();
        gameState.player = data;
        
        // 行動データを取得
        const actionsResponse = await fetch('/api/actions');
        gameState.actions = await actionsResponse.json();
        
        updateUI();
        renderActions();
        showScreen('game-screen');
    } catch (error) {
        console.error('ゲーム開始エラー:', error);
        alert('ゲームの開始に失敗しました');
    }
});

// UI更新
function updateUI() {
    const player = gameState.player;
    
    // プレイヤー名
    document.getElementById('player-name-display').textContent = player.name;
    
    // ターン数
    document.getElementById('turns').textContent = player.turns_remaining;
    
    // スタミナ
    const staminaPercent = (player.stamina / player.max_stamina) * 100;
    document.getElementById('stamina-fill').style.width = staminaPercent + '%';
    document.getElementById('stamina-text').textContent = 
        `${Math.round(player.stamina)}/${player.max_stamina}`;
    
    // スタミナバーの色変更
    const staminaFill = document.getElementById('stamina-fill');
    if (staminaPercent > 60) {
        staminaFill.style.background = 'linear-gradient(90deg, #4CAF50, #8BC34A)';
    } else if (staminaPercent > 30) {
        staminaFill.style.background = 'linear-gradient(90deg, #FF9800, #FFC107)';
    } else {
        staminaFill.style.background = 'linear-gradient(90deg, #F44336, #E91E63)';
    }
    
    // 能力値
    Object.keys(player.stats).forEach(statName => {
        const statValue = player.stats[statName];
        const rank = player.ranks[statName];
        
        document.getElementById(`stat-${statName}`).style.width = statValue + '%';
        document.getElementById(`rank-${statName}`).textContent = rank;
        document.getElementById(`rank-${statName}`).className = `rank rank-${rank}`;
    });
    
    // イベントログ
    const eventsList = document.getElementById('events-list');
    eventsList.innerHTML = '';
    player.events.forEach(event => {
        const eventItem = document.createElement('p');
        eventItem.className = 'event-item';
        eventItem.textContent = event;
        eventsList.appendChild(eventItem);
    });
    
    // 育成終了チェック
    if (player.turns_remaining <= 0) {
        showResultScreen();
    }
}

// 行動ボタンを生成
function renderActions() {
    const container = document.getElementById('actions-container');
    container.innerHTML = '';
    
    Object.entries(gameState.actions).forEach(([actionName, actionData]) => {
        const actionCard = document.createElement('div');
        actionCard.className = 'action-card';
        
        const staminaCost = actionData.stamina_cost;
        const staminaClass = staminaCost < 0 ? 'stamina-gain' : 'stamina-cost';
        const staminaText = staminaCost < 0 ? `+${Math.abs(staminaCost)}` : `-${staminaCost}`;
        
        // 能力値上昇を表示
        let statsText = '';
        Object.entries(actionData.stats).forEach(([stat, value]) => {
            statsText += `<div class="stat-gain">${stat} +${value}</div>`;
        });
        
        actionCard.innerHTML = `
            <h4>${actionName}</h4>
            <p class="action-desc">${actionData.description}</p>
            <div class="action-effects">
                ${statsText}
                <div class="${staminaClass}">体力 ${staminaText}</div>
            </div>
        `;
        
        actionCard.addEventListener('click', () => performAction(actionName));
        container.appendChild(actionCard);
    });
}

// 行動実行
async function performAction(actionName) {
    try {
        const response = await fetch('/api/train', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ action: actionName })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            gameState.player = data;
            updateUI();
            
            // アニメーション効果
            const actionsContainer = document.getElementById('actions-container');
            actionsContainer.style.opacity = '0.5';
            setTimeout(() => {
                actionsContainer.style.opacity = '1';
            }, 200);
        } else {
            alert(data.error || '行動に失敗しました');
            if (data.player) {
                gameState.player = data.player;
                updateUI();
            }
        }
    } catch (error) {
        console.error('行動実行エラー:', error);
        alert('行動の実行に失敗しました');
    }
}

// 結果画面表示
function showResultScreen() {
    const player = gameState.player;
    const finalStats = document.getElementById('final-stats');
    
    let statsHTML = '<h3>' + player.name + 'の最終能力</h3><div class="final-stats-grid">';
    
    Object.keys(player.stats).forEach(statName => {
        const rank = player.ranks[statName];
        statsHTML += `
            <div class="final-stat-item">
                <span class="stat-name">${statName}</span>
                <span class="rank rank-${rank} rank-large">${rank}</span>
            </div>
        `;
    });
    
    statsHTML += '</div>';
    
    // 総合評価
    const rankValues = { 'S': 7, 'A': 6, 'B': 5, 'C': 4, 'D': 3, 'E': 2, 'F': 1, 'G': 0 };
    const avgValue = Object.values(player.ranks).reduce((sum, rank) => sum + rankValues[rank], 0) / 5;
    
    let overallRank = 'G';
    if (avgValue >= 6.5) overallRank = 'S';
    else if (avgValue >= 5.5) overallRank = 'A';
    else if (avgValue >= 4.5) overallRank = 'B';
    else if (avgValue >= 3.5) overallRank = 'C';
    else if (avgValue >= 2.5) overallRank = 'D';
    else if (avgValue >= 1.5) overallRank = 'E';
    else if (avgValue >= 0.5) overallRank = 'F';
    
    statsHTML += `
        <div class="overall-rank">
            <h3>総合評価</h3>
            <div class="rank rank-${overallRank}" style="font-size: 4em; padding: 20px;">${overallRank}</div>
        </div>
    `;
    
    finalStats.innerHTML = statsHTML;
    showScreen('result-screen');
}

// 再スタート
document.getElementById('restart-btn').addEventListener('click', () => {
    showScreen('start-screen');
    document.getElementById('player-name').value = '新人棋士';
});

