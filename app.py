"""将棋プレイヤー育成ゲーム - Flaskバックエンド"""
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from player import ShogiPlayer

app = Flask(__name__, static_folder='static')
CORS(app)

# ゲームセッション（簡易版：実際にはセッション管理が必要）
game_sessions = {}


@app.route('/')
def index():
    """メインページ"""
    return send_from_directory('static', 'index.html')


@app.route('/api/start', methods=['POST'])
def start_game():
    """新しいゲームを開始"""
    data = request.json
    player_name = data.get('name', '新人棋士')
    
    # セッションIDを生成（簡易版）
    session_id = str(len(game_sessions) + 1)
    player = ShogiPlayer(player_name)
    game_sessions[session_id] = player
    
    return jsonify({
        'success': True,
        'session_id': session_id,
        'stats': player.get_stats()
    })


@app.route('/api/train', methods=['POST'])
def train():
    """育成アクションを実行"""
    data = request.json
    session_id = data.get('session_id')
    action = data.get('action')
    
    if session_id not in game_sessions:
        return jsonify({
            'success': False,
            'message': 'セッションが見つかりません'
        }), 404
    
    player = game_sessions[session_id]
    result = player.train(action)
    
    return jsonify(result)


@app.route('/api/stats', methods=['GET'])
def get_stats():
    """現在の能力値を取得"""
    session_id = request.args.get('session_id')
    
    if session_id not in game_sessions:
        return jsonify({
            'success': False,
            'message': 'セッションが見つかりません'
        }), 404
    
    player = game_sessions[session_id]
    
    return jsonify({
        'success': True,
        'stats': player.get_stats(),
        'overall_rating': player.get_overall_rating()
    })


if __name__ == '__main__':
    app.run(debug=True, port=5000)

