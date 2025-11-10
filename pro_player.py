"""プロモード用のプレイヤークラス"""
import random
from typing import Dict, Optional


class ProPlayer:
    """プロモード用プレイヤークラス"""
    
    # 級位・段位の定義
    RANKS = ['7級', '6級', '5級', '4級', '3級', '2級', '1級', '初段', '二段', '三段']
    RANK_INDEX = {rank: i for i, rank in enumerate(RANKS)}
    
    # 季節の定義
    SEASONS = ['春', '夏', '秋', '冬']
    
    def __init__(self, name: str, strategy_type: str, bonus_stats: list):
        self.name = name
        self.strategy_type = strategy_type
        
        # 初期能力値（1-40のランダム）
        self.joseki_power = random.randint(1, 40)
        self.chuban_power = random.randint(1, 40)
        self.shuban_power = random.randint(1, 40)
        self.clutch = random.randint(1, 40)
        self.tsume = random.randint(1, 40)
        
        # ボーナスを適用（+10〜15）
        for stat in bonus_stats:
            bonus = random.randint(10, 15)
            current_value = getattr(self, stat)
            setattr(self, stat, min(100, current_value + bonus))
        
        # ゲーム進行関連
        self.age = 11  # 11歳から開始
        self.season_index = 0  # 春から開始
        self.turn = 0
        
        # ゲームモード
        self.mode = 'amateur'  # amateur, shoreikai, sandan
        self.rank = '6級'  # 奨励会入会時
        self.shoreikai_entry = False  # 奨励会入会済みか
        
        # 三段リーグ関連
        self.sandan_league_wins = 0  # 現在のリーグ戦の勝ち数
        self.sandan_league_games = 0  # 現在のリーグ戦の対局数
        
        # スタミナ
        self.stamina = 100
        self.max_stamina = 100
        
        # ゲームオーバーフラグ
        self.game_over = False
        self.game_over_reason = None
        self.cleared = False  # プロ入り達成
        
    def get_season(self) -> str:
        """現在の季節を取得"""
        return self.SEASONS[self.season_index]
    
    def get_age_season_display(self) -> str:
        """年齢と季節の表示文字列を取得"""
        return f"{self.age}歳 {self.get_season()}"
    
    def _simulate_matches(self, probability: float, games: int) -> int:
        """勝率と局数から勝ち数をシミュレート（適度なランダム性）"""
        probability = max(0.05, min(0.95, probability))
        expected = probability * games
        # 完全な二項分布では振れ幅が大きすぎるため、二項結果と期待値をブレンドする
        binomial_wins = sum(1 for _ in range(games) if random.random() < probability)
        blended = 0.5 * expected + 0.5 * binomial_wins
        noise = random.gauss(0, 0.4)
        wins = int(round(blended + noise))
        return max(0, min(games, wins))
    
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
        """現在の状態を取得"""
        return {
            'name': self.name,
            'strategy_type': self.strategy_type,
            'age': self.age,
            'season': self.get_season(),
            'age_season_display': self.get_age_season_display(),
            'mode': self.mode,
            'rank': self.rank,
            'shoreikai_entry': self.shoreikai_entry,
            'turn': self.turn,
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
            'stamina': self.stamina,
            'max_stamina': self.max_stamina,
            'game_over': self.game_over,
            'game_over_reason': self.game_over_reason,
            'cleared': self.cleared,
            'sandan_league_wins': self.sandan_league_wins,
            'sandan_league_games': self.sandan_league_games
        }
    
    def train(self, action: str) -> Dict:
        """育成アクションを実行"""
        if self.game_over or self.cleared:
            return {
                'success': False,
                'message': 'ゲームが終了しています'
            }
        
        # アクションごとの効果（育成モードと同じ）
        actions = {
            'kifu': {
                'name': '棋譜並べ',
                'stamina_cost': 15,
                'effects': {
                    'joseki_power': (1, 2),
                    'chuban_power': (2, 3),
                    'shuban_power': (1, 2)
                }
            },
            'tsume_shogi': {
                'name': '詰将棋',
                'stamina_cost': 20,
                'effects': {
                    'tsume': (3, 5),
                    'shuban_power': (1, 2)
                }
            },
            'hisshi': {
                'name': '必死問題',
                'stamina_cost': 20,
                'effects': {
                    'shuban_power': (3, 5),
                    'tsume': (1, 2)
                }
            },
            'software_study': {
                'name': 'ソフト研究',
                'stamina_cost': 25,
                'effects': {
                    'joseki_power': (3, 4),
                    'chuban_power': (1, 2)
                }
            },
            'study_group': {
                'name': '研究会',
                'stamina_cost': 20,
                'effects': {
                    'joseki_power': (1, 2),
                    'chuban_power': (1, 2),
                    'shuban_power': (1, 2)
                }
            },
            'tournament': {
                'name': '大会',
                'stamina_cost': 30,
                'effects': {
                    'clutch': (3, 5),
                    'joseki_power': (1, 2),
                    'chuban_power': (1, 2),
                    'shuban_power': (1, 2)
                }
            },
            'meditation': {
                'name': '瞑想',
                'stamina_cost': -20,
                'effects': {
                    'clutch': (1, 2)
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
        
        # スタミナチェック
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
        
        # ターン進行
        prev_season = self.get_season()
        self.turn += 1
        self.season_index = (self.season_index + 1) % 4
        
        # 年齢更新（4ターンで1年）
        if self.season_index == 0:
            self.age += 1
        
        # ゲームオーバーチェック
        self._check_game_over()
        
        # 季節イベントチェック
        event_result = None
        if self.mode == 'amateur' and prev_season == '夏':
            # 奨励会入会試験（夏終了時）
            event_result = self._check_shoreikai_exam()
        elif self.mode == 'shoreikai':
            # 奨励会例会
            event_result = self._check_shoreikai_meeting()
        elif self.mode == 'sandan':
            # 三段リーグ
            event_result = self._check_sandan_league(prev_season)
        
        response = {
            'success': True,
            'message': f'{action_data["name"]}を実行しました！',
            'results': results,
            'stamina_change': -action_data['stamina_cost'],
            'current_stats': self.get_stats()
        }
        
        if event_result:
            response['event'] = event_result
        
        return response
    
    def _check_game_over(self):
        """ゲームオーバーチェック"""
        # アマチュア時代：15歳秋終了後に奨励会に入れなければゲームオーバー
        if self.mode == 'amateur' and self.age == 15 and self.get_season() == '秋' and not self.shoreikai_entry:
            self.game_over = True
            self.game_over_reason = '15歳秋までに奨励会に入会できませんでした...'
        
        # 奨励会時代：21歳冬終了後に初段になっていなければゲームオーバー
        if self.mode == 'shoreikai' and self.age == 21 and self.get_season() == '冬':
            rank_index = self.RANK_INDEX.get(self.rank, 0)
            if rank_index < self.RANK_INDEX['初段']:
                self.game_over = True
                self.game_over_reason = '21歳冬までに初段になれませんでした...'
        
        # 三段時代：26歳冬終了後にプロ入りできなければゲームオーバー
        if self.mode == 'sandan' and self.age == 26 and self.get_season() == '冬' and not self.cleared:
            self.game_over = True
            self.game_over_reason = '26歳冬までにプロ入りできませんでした...'
    
    def _check_shoreikai_exam(self) -> Optional[Dict]:
        """奨励会入会試験"""
        if self.shoreikai_entry:
            return None
        
        # 能力値に基づいて6局の結果を決定
        avg_stat = (self.joseki_power + self.chuban_power + self.shuban_power + self.clutch + self.tsume) / 5
        win_probability = min(0.9, max(0.3, (avg_stat + 35) / 150))
        
        wins = self._simulate_matches(win_probability, 6)
        
        if wins >= 4:
            self.shoreikai_entry = True
            self.mode = 'shoreikai'
            self.rank = '6級'
            return {
                'name': '🎉 奨励会入会試験',
                'message': f'奨励会入会試験の結果：{wins}勝{6-wins}敗\n合格！奨励会に入会しました！',
                'effects': [f'{wins}勝{6-wins}敗', '奨励会入会！']
            }
        else:
            return {
                'name': '📝 奨励会入会試験',
                'message': f'奨励会入会試験の結果：{wins}勝{6-wins}敗\n不合格...来年また挑戦します',
                'effects': [f'{wins}勝{6-wins}敗']
            }
    
    def _check_shoreikai_meeting(self) -> Optional[Dict]:
        """奨励会例会"""
        # 能力値に基づいて6局の結果を決定
        avg_stat = (self.joseki_power + self.chuban_power + self.shuban_power + self.clutch + self.tsume) / 5
        rank_index = self.RANK_INDEX.get(self.rank, 0)

        # 級位が上がるほど難易度が上昇するが、振れ幅は控えめに
        difficulty = rank_index * 0.022
        win_probability = min(0.9, max(0.24, (avg_stat + 25) / 135 - difficulty))

        wins = self._simulate_matches(win_probability, 6)

        old_rank = self.rank
        rank_index = self.RANK_INDEX.get(self.rank, 0)

        # 昇級/昇段の閾値（初段未満:4勝、初段以上:5勝）
        shodan_index = self.RANK_INDEX['初段']
        promotion_threshold = 4 if rank_index < shodan_index else 5

        if wins >= promotion_threshold:
            if rank_index < len(self.RANKS) - 1:
                next_rank = self.RANKS[rank_index + 1]
                self.rank = next_rank
                if next_rank == '三段':
                    self.mode = 'sandan'
                    return {
                        'name': '🌟 奨励会例会',
                        'message': f'例会の結果：{wins}勝{6-wins}敗\n{old_rank}から{self.rank}に昇段！三段リーグに進出！',
                        'effects': [f'{wins}勝{6-wins}敗', f'{old_rank}→{self.rank}']
                    }
                else:
                    return {
                        'name': '📈 奨励会例会',
                        'message': f'例会の結果：{wins}勝{6-wins}敗\n{old_rank}から{self.rank}に昇級！',
                        'effects': [f'{wins}勝{6-wins}敗', f'{old_rank}→{self.rank}']
                    }
        elif wins <= 1:
            # 降級
            if self.rank == '7級':
                self.game_over = True
                self.game_over_reason = '7級からさらに降級してしまいました...'
                return {
                    'name': '📉 奨励会例会',
                    'message': f'例会の結果：{wins}勝{6-wins}敗\nさらなる降級により引退となりました',
                    'effects': [f'{wins}勝{6-wins}敗', '引退...']
                }
            elif self.rank == '6級':
                self.rank = '7級'
                return {
                    'name': '📉 奨励会例会',
                    'message': f'例会の結果：{wins}勝{6-wins}敗\n{old_rank}から{self.rank}に降級...',
                    'effects': [f'{wins}勝{6-wins}敗', f'{old_rank}→{self.rank}']
                }
            elif rank_index > 0:
                self.rank = self.RANKS[rank_index - 1]
                return {
                    'name': '📉 奨励会例会',
                    'message': f'例会の結果：{wins}勝{6-wins}敗\n{old_rank}から{self.rank}に降級...',
                    'effects': [f'{wins}勝{6-wins}敗', f'{old_rank}→{self.rank}']
                }

        return {
            'name': '📋 奨励会例会',
            'message': f'例会の結果：{wins}勝{6-wins}敗\n級位は変動なし',
            'effects': [f'{wins}勝{6-wins}敗']
        }
    
    def _check_sandan_league(self, previous_season: str) -> Optional[Dict]:
        """三段リーグ"""
        # 能力値に基づいて6局の結果を決定
        avg_stat = (self.joseki_power + self.chuban_power + self.shuban_power + self.clutch + self.tsume) / 5
        win_probability = min(0.92, max(0.28, (avg_stat + 30) / 140))
        
        wins = self._simulate_matches(win_probability, 6)
        
        self.sandan_league_wins += wins
        self.sandan_league_games += 6
        
        # 現在の期間を判定（春・夏 = 0, 秋・冬 = 1）
        if previous_season in ['春', '夏']:
            period_name = '春夏'
        else:
            period_name = '秋冬'
        
        # 2ターンごと（春夏または秋冬の終わり）に結果判定
        if previous_season in ['夏', '冬']:
            # リーグ期間終了
            total_wins = self.sandan_league_wins
            total_games = self.sandan_league_games
            
            if total_wins >= 11:
                # プロ入り！
                self.cleared = True
                self.game_over = True
                return {
                    'name': '🏆 プロ入り！',
                    'message': f'{period_name}リーグの結果：{wins}勝{6-wins}敗\n通算{total_wins}勝{total_games-total_wins}敗でプロ入りを果たしました！',
                    'effects': [f'{wins}勝{6-wins}敗', f'通算{total_wins}勝', 'プロ入り達成！']
                }
            else:
                # リーグリセット
                self.sandan_league_wins = 0
                self.sandan_league_games = 0
                return {
                    'name': f'📊 {period_name}リーグ',
                    'message': f'{period_name}リーグの結果：{wins}勝{6-wins}敗\n通算{total_wins}勝{total_games-total_wins}敗でプロ入りならず...次期リーグに挑戦します',
                    'effects': [f'{wins}勝{6-wins}敗', f'通算{total_wins}勝{total_games-total_wins}敗']
                }
        else:
            return {
                'name': f'📊 {period_name}リーグ',
                'message': f'{period_name}リーグ：{wins}勝{6-wins}敗\n通算{self.sandan_league_wins}勝{self.sandan_league_games-self.sandan_league_wins}敗',
                'effects': [f'{wins}勝{6-wins}敗']
            }

