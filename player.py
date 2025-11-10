"""将棋プレイヤーの育成システム"""
import random
from typing import Dict, List


class ShogiPlayer:
    """将棋プレイヤークラス"""
    
    # 能力値のランク定義
    RANKS = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S']
    RANK_VALUES = {rank: i * 10 for i, rank in enumerate(RANKS)}
    
    def __init__(self, name: str = "新人棋士"):
        self.name = name
        # 各能力値（1-100の範囲、初期値1-40でランダム、100=最大）
        self.joseki_power = random.randint(1, 40)  # 序盤力
        self.chuban_power = random.randint(1, 40)  # 中盤力
        self.shuban_power = random.randint(1, 40)  # 終盤力
        self.clutch = random.randint(1, 40)  # 勝負強さ
        self.tsume = random.randint(1, 40)  # 詰め
        
        # 戦法タイプをランダムで決定
        self.strategy_type = random.choice(['振り飛車党', '居飛車党', 'オールラウンダー'])
        
        self.turn = 0  # 育成ターン数
        self.max_turns = 30  # 最大ターン数
        self.stamina = 100  # スタミナ
        self.max_stamina = 100
        
    def get_rank(self, value: int) -> str:
        """能力値からランクを取得"""
        if value >= 90:
            return 'S'
        elif value >= 80:
            return 'A'
        elif value >= 70:
            return 'B'
        elif value >= 60:
            return 'C'
        elif value >= 50:
            return 'D'
        elif value >= 40:
            return 'E'
        elif value >= 30:
            return 'F'
        else:
            return 'G'
    
    def get_stats(self) -> Dict:
        """現在の能力値を取得"""
        return {
            'name': self.name,
            'strategy_type': self.strategy_type,
            'stats': {
                'joseki_power': {
                    'value': self.joseki_power,
                    'rank': self.get_rank(self.joseki_power)
                },
                'chuban_power': {
                    'value': self.chuban_power,
                    'rank': self.get_rank(self.chuban_power)
                },
                'shuban_power': {
                    'value': self.shuban_power,
                    'rank': self.get_rank(self.shuban_power)
                },
                'clutch': {
                    'value': self.clutch,
                    'rank': self.get_rank(self.clutch)
                },
                'tsume': {
                    'value': self.tsume,
                    'rank': self.get_rank(self.tsume)
                }
            },
            'turn': self.turn,
            'max_turns': self.max_turns,
            'stamina': self.stamina,
            'max_stamina': self.max_stamina,
            'is_finished': self.turn >= self.max_turns
        }
    
    def train(self, action: str) -> Dict:
        """育成アクションを実行"""
        if self.turn >= self.max_turns:
            return {
                'success': False,
                'message': '育成期間が終了しました'
            }
        
        # アクションごとの効果
        actions = {
            'kifu': {
                'name': '棋譜並べ',
                'stamina_cost': 15,
                'effects': {
                    'joseki_power': (2, 4),
                    'chuban_power': (5, 7),
                    'shuban_power': (2, 3)
                }
            },
            'tsume_shogi': {
                'name': '詰将棋',
                'stamina_cost': 20,
                'effects': {
                    'tsume': (7, 10),
                    'shuban_power': (3, 5)
                }
            },
            'hisshi': {
                'name': '必死問題',
                'stamina_cost': 20,
                'effects': {
                    'shuban_power': (7, 10),
                    'tsume': (2, 4)
                }
            },
            'software_study': {
                'name': 'ソフト研究',
                'stamina_cost': 25,
                'effects': {
                    'joseki_power': (6, 9),
                    'chuban_power': (3, 5)
                }
            },
            'study_group': {
                'name': '研究会',
                'stamina_cost': 20,
                'effects': {
                    'joseki_power': (3, 5),
                    'chuban_power': (3, 5),
                    'shuban_power': (3, 5)
                }
            },
            'tournament': {
                'name': '大会',
                'stamina_cost': 30,
                'effects': {
                    'clutch': (7, 11),
                    'joseki_power': (2, 4),
                    'chuban_power': (2, 4),
                    'shuban_power': (2, 4)
                }
            },
            'meditation': {
                'name': '瞑想',
                'stamina_cost': -20,
                'effects': {
                    'clutch': (3, 5)
                }
            },
            'rest': {
                'name': '休憩',
                'stamina_cost': -40,
                'effects': {}
            }
        }
        
        if action not in actions:
            return {
                'success': False,
                'message': '不正なアクションです'
            }
        
        action_data = actions[action]
        
        # スタミナチェック（休憩と瞑想以外）
        if action not in ['rest', 'meditation'] and self.stamina <= 0:
            return {
                'success': False,
                'message': 'スタミナが足りません！休憩か瞑想をしてください'
            }
        
        self.stamina -= action_data['stamina_cost']
        self.stamina = max(0, min(self.max_stamina, self.stamina))
        
        results = []
        
        # 能力値の上昇
        for stat, (min_gain, max_gain) in action_data['effects'].items():
            gain = random.randint(min_gain, max_gain)
            old_value = getattr(self, stat)
            new_value = min(100, old_value + gain)
            setattr(self, stat, new_value)
            results.append(f"{stat}: +{gain}")
        
        self.turn += 1
        
        # ランダムイベントの発生チェック
        event_result = self._check_random_event()
        
        response = {
            'success': True,
            'message': f'{action_data["name"]}を実行しました！',
            'results': results,
            'stamina_change': -action_data['stamina_cost'],
            'current_stats': self.get_stats()
        }
        
        # イベントが発生した場合
        if event_result:
            response['event'] = event_result
        
        return response
    
    def _check_random_event(self) -> Dict:
        """ランダムイベントをチェックして発生させる"""
        # イベントリスト（各イベントに確率を設定）
        events = [
            # ポジティブイベント
            {
                'probability': 0.015,  # 1.5%
                'name': '📚 将棋の名著を見つけた',
                'description': '古本屋で素晴らしい棋書を発見！',
                'effects': {
                    'stat_bonus': {
                        'joseki_power': random.randint(5, 8),
                        'chuban_power': random.randint(3, 5)
                    }
                }
            },
            {
                'probability': 0.015,  # 1.5%
                'name': '🌟 師匠から秘伝書を授かった',
                'description': 'これは貴重な棋譜だ...',
                'effects': {
                    'stat_bonus': {
                        random.choice(['joseki_power', 'chuban_power', 'shuban_power', 'tsume']): random.randint(8, 12)
                    }
                }
            },
            {
                'probability': 0.01,  # 1%
                'name': '💤 最高の睡眠が取れた',
                'description': '体調が万全だ！',
                'effects': {
                    'stamina_bonus': random.randint(15, 25)
                }
            },
            {
                'probability': 0.02,  # 2%
                'name': '😊 良いアドバイスをもらった',
                'description': '先輩棋士からヒントを得た',
                'effects': {
                    'stat_bonus': {
                        random.choice(['joseki_power', 'chuban_power', 'shuban_power']): random.randint(3, 6)
                    }
                }
            },
            {
                'probability': 0.01,  # 1%
                'name': '✨ ひらめきが降りてきた',
                'description': '新しい手筋を思いついた！',
                'effects': {
                    'stat_bonus': {
                        'chuban_power': random.randint(5, 8),
                        'clutch': random.randint(3, 5)
                    }
                }
            },
            {
                'probability': 0.008,  # 0.8%
                'name': '🎁 プロ棋士との偶然の出会い',
                'description': 'トッププロから直接教えを受けた！',
                'effects': {
                    'stat_bonus': {
                        'joseki_power': random.randint(4, 6),
                        'chuban_power': random.randint(4, 6),
                        'shuban_power': random.randint(4, 6)
                    }
                }
            },
            {
                'probability': 0.012,  # 1.2%
                'name': '🔥 モチベーションが上がった',
                'description': '強くなりたい気持ちが溢れる！',
                'effects': {
                    'stat_bonus': {
                        'clutch': random.randint(5, 8)
                    },
                    'stamina_bonus': random.randint(10, 15)
                }
            },
            {
                'probability': 0.005,  # 0.5%
                'name': '🏆 対局で大勝利',
                'description': '強豪に勝って自信がついた！',
                'effects': {
                    'stat_bonus': {
                        'clutch': random.randint(8, 12),
                        'joseki_power': random.randint(3, 5),
                        'chuban_power': random.randint(3, 5),
                        'shuban_power': random.randint(3, 5)
                    }
                }
            },
            # ネガティブイベント
            {
                'probability': 0.015,  # 1.5%
                'name': '🤕 体調を崩した',
                'description': '少し無理をしすぎたかも...',
                'effects': {
                    'stamina_penalty': random.randint(15, 25)
                }
            },
            {
                'probability': 0.01,  # 1%
                'name': '😰 スランプに陥った',
                'description': '思うように指せない日が続く...',
                'effects': {
                    'stat_penalty': {
                        random.choice(['joseki_power', 'chuban_power', 'shuban_power']): random.randint(2, 4)
                    }
                }
            },
            {
                'probability': 0.012,  # 1.2%
                'name': '😪 寝不足',
                'description': '昨日は徹夜で研究してしまった...',
                'effects': {
                    'stamina_penalty': random.randint(10, 15)
                }
            },
            {
                'probability': 0.008,  # 0.8%
                'name': '📱 集中力が続かない',
                'description': 'なんだか気が散ってしまう...',
                'effects': {
                    'stat_penalty': {
                        'clutch': random.randint(2, 4)
                    }
                }
            },
            # 特殊イベント
            {
                'probability': 0.01,  # 1%
                'name': '🎯 重要な一局',
                'description': '強豪との対局が組まれた！',
                'effects': {
                    'stat_bonus': {
                        'clutch': random.randint(6, 9)
                    },
                    'stamina_penalty': random.randint(10, 15)
                }
            },
            {
                'probability': 0.008,  # 0.8%
                'name': '📖 新戦法の研究',
                'description': '最新の戦法を学んだ',
                'effects': {
                    'stat_bonus': {
                        'joseki_power': random.randint(6, 10)
                    },
                    'stamina_penalty': random.randint(5, 10)
                }
            },
            {
                'probability': 0.015,  # 1.5%
                'name': '🍜 美味しい食事',
                'description': 'バランスの良い食事で体調万全！',
                'effects': {
                    'stamina_bonus': random.randint(5, 10),
                    'stat_bonus': {
                        random.choice(['joseki_power', 'chuban_power', 'shuban_power', 'clutch', 'tsume']): random.randint(2, 4)
                    }
                }
            },
            # 戦法タイプ変化イベント
            {
                'probability': 0.008,  # 0.8%
                'name': '🔄 新しい戦法に目覚めた',
                'description': '研究を続けるうちに新たな可能性が見えてきた！',
                'effects': {
                    'strategy_change': True
                }
            },
            {
                'probability': 0.005,  # 0.5%
                'name': '⚡ 戦法の転向',
                'description': '運命的な対局で新しい戦法の魅力に気づいた',
                'effects': {
                    'strategy_change': True
                }
            },
        ]
        
        # 各イベントを確率でチェック
        for event in events:
            if random.random() < event['probability']:
                # イベント発生！
                event_message = f"{event['name']}\n{event['description']}"
                effects_applied = []
                
                # 能力値ボーナスを適用
                if 'stat_bonus' in event['effects']:
                    for stat, bonus in event['effects']['stat_bonus'].items():
                        old_value = getattr(self, stat)
                        new_value = min(100, old_value + bonus)
                        setattr(self, stat, new_value)
                        effects_applied.append(f"{stat} +{bonus}")
                
                # 能力値ペナルティを適用
                if 'stat_penalty' in event['effects']:
                    for stat, penalty in event['effects']['stat_penalty'].items():
                        old_value = getattr(self, stat)
                        new_value = max(0, old_value - penalty)
                        setattr(self, stat, new_value)
                        effects_applied.append(f"{stat} -{penalty}")
                
                # スタミナボーナスを適用
                if 'stamina_bonus' in event['effects']:
                    bonus = event['effects']['stamina_bonus']
                    self.stamina = min(self.max_stamina, self.stamina + bonus)
                    effects_applied.append(f"スタミナ +{bonus}")
                
                # スタミナペナルティを適用
                if 'stamina_penalty' in event['effects']:
                    penalty = event['effects']['stamina_penalty']
                    self.stamina = max(0, self.stamina - penalty)
                    effects_applied.append(f"スタミナ -{penalty}")
                
                # 戦法タイプ変化を適用
                if 'strategy_change' in event['effects'] and event['effects']['strategy_change']:
                    old_strategy = self.strategy_type
                    # 現在と異なる戦法タイプをランダムに選択
                    available_strategies = ['振り飛車党', '居飛車党', 'オールラウンダー']
                    available_strategies.remove(old_strategy)
                    new_strategy = random.choice(available_strategies)
                    self.strategy_type = new_strategy
                    effects_applied.append(f"{old_strategy} → {new_strategy}")
                
                return {
                    'name': event['name'],
                    'message': event_message,
                    'effects': effects_applied
                }
        
        return None
    
    def get_overall_rating(self) -> str:
        """総合評価を取得"""
        total = (self.joseki_power + self.chuban_power + 
                self.shuban_power + self.clutch + self.tsume)
        avg = total / 5
        return self.get_rank(int(avg))

