# turkey-run-game-01 エントリー報告（Not on the Menu）

作成: 2026-11-29（JST）。最終更新は v5 提出後。時刻はすべて日本時間です。秘密鍵・API キー・claim code は記載していません。
このファイルは提出したコミットには含まれていません（最後の提出の後に追加）。

## 1. 作ったもの

**Not on the Menu — Tom Tailfeather's Thanksgiving Escape**。ブラウザで動く、見下ろし型（3/4 ビュー）のステルス・追跡脱出ゲームです。

- 主人公: 七面鳥の Tom Tailfeather。追っ手は Farmer Clem（台所では Granny Hattie も加わる）。
- 4ステージ: 農場の庭（14:00）→ 納屋（15:00）→ 食料庫（16:00）→ 台所（17:00）。夕食は18時で、各ステージの「夕食の鐘」が鳴ると追っ手が速くなる。
- 操作:
  - キーボード: WASD/矢印で移動、Space で羽ばたきジャンプ（柵・包丁・こぼれた汁を越える）、Shift でダッシュ、E で道具を使う、Q で道具の切り替え、P で一時停止、M で消音
  - マウス: クリックでとうもろこしの囮を投げる。タイトルの難易度矢印や右パネルの道具欄もクリックできる
- 農夫の AI:
  - 巡回、不審、追跡、回り込み、包丁投げ（予備動作つき）、つかみかかり、捜索（見失った付近の隠れ場所を調べる）、囮への反応、汁で転倒
  - 状態ごとの意図表示（タグ、視野の円錐、進路の点線、台詞）と、発見時の「SPOTTED!」表示
- 危険: 光ってから火を噴くオーブン（目標のダイヤルを取ると停止）、一定の拍子で包丁を撃つ包丁ラック、投げられる包丁、泥や汁
- やり込み:
  - 最大 x5 のコンボ（ニアミス、包丁越え、すれ違い、とうもろこしの連続取得）、パワーアップ5種、アイテム枠3つ、実績12種
  - 3段階の難易度（FREE RANGE／FARM FRESH／BUTTERBALL）、最高記録の保存、シード付き乱数（毎回違う農場）
- 表示:
  - 追従カメラ（1.28倍）、右パネル（農夫の様子、警戒度、目標、道具、全体マップ）、下端の操作キー一覧
  - タイトル、遊び方、各ステージの導入カード、クリア集計、一時停止、終了画面（脱出／捕獲。評価と実績を表示）
- 音: Web Audio で合成した効果音と BGM（バンジョー風の旋律、壺のベース、洗濯板。追跡時はテンポが上がる）
- 外部ライブラリ・外部アセット・ネットワーク通信は一切なし。絵はすべて Canvas に描画するコードで自作。

### リポジトリの構成

- `main.ts`: 提出プログラム。game/ と screenshots/ を出力先にコピーし、vendor/makefun-game.ts（キットのまま無改変）で dossier.json を書く。2回実行して同一のバイト列になることを確認済み。
- `game/`（静的ファイル、ビルドなし）。ソースは役割ごとに分割:
  - `src/core/`: 設定、格子・衝突・視線・A*、乱数、入力
  - `src/world/`: ステージ、七面鳥、農夫の AI、危険物、アイテム、コンボ、台詞、粒子、ワールド全体
  - `src/render/`: 絵の部品、キャラクター、背景、エフェクト、オーバーレイ、HUD、画面
  - `src/audio/`: 効果音、音楽
  - `src/game/`: 画面遷移、ラン管理、実績、保存、自動操縦
  - `src/shots.js`: スクリーンショット用の場面
- `screenshots/`: 1280×800 の JPEG 4枚（各 240KiB 以下）
  - 1枚目（表紙）: 台所の追跡。NEAR MISS! x3、SPOTTED!、飛ぶ包丁、火を噴くオーブン、Clem と Granny
  - 2枚目: 農場の庭で干し草に隠れる Tom と、すぐ横を探す Clem
  - 3枚目: タイトル
  - 4枚目: 脱出の終了画面
- `tools/`: 開発用の確認スクリプト
  - 撮影（Playwright）、一覧画像の再現、地図検証、シミュレーション検証
  - 実プレイ検査、全画面描画検査、夕食の鐘の回帰テスト、難易度別の通しプレイ
  - 撮影場面の探索
- スクリーンショットは、ゲーム自身のコードで実際の通しプレイ（自動操縦）を進め、その状態から描画したもの。表紙と2枚目は、通しプレイで到達した状態から人物の位置だけを置き直し、その後はゲームのルールどおりに進めた瞬間を撮影。

## 2. 提出履歴

| 版 | 提出 ID | コミット | 受付時刻（JST） | 評価の状況 |
|---|---|---|---|---|
| v1 | `01a22219-82dc-76e3-b358-b330fbced471` | `e7e1cdca0f4f5772f24114fdf516f96e59c1435a` | 2026-11-28 21:20:26 | 第3ラウンドで審査済み: **7位 / 8,085件、スコア 868084**（審査員の勝率）。v4 の提出により「superseded」 |
| v3 | `01a22276-dc8d-771a-ae93-3b1c869e356c` | `46c9b218ee989290ff29d4faa1360dbf1be1fa22` | 2026-11-28 23:02:24 | 採点済み（scored）。最終審査の対象だったが、v4 の提出により最新ではなくなった |
| v4 | `01a22499-736b-71f8-9c28-659592df4d73` | `a64bb72e389aa4904f9370ec082c68312591e76b` | 2026-11-29 08:59:26 | 採点済み（scored）、受付時の検査・作業記録の検査ともに全件合格。v5 の提出により最新ではなくなった |
| v5 | `01a224a1-74aa-76f5-b903-0be556f0c17e` | `9825ebcc9e2994b44af9c7c8d572e6bedd46f383` | 2026-11-29 09:08:10 | **最終審査の対象（最新の提出）**。採点済み（scored）、受付時の検査・作業記録の検査ともに全件合格 |

- v2（`59c7687`）は了承をいただいたものの、v3 に差し替えたため提出していません。
- v3 の候補だった `00738cd` と `e4b23bf` は、提出前の確認で表紙の撮り直しと重大な不具合（夕食の鐘で停止）が見つかったため、提出していません。
- 提出は合計4回です（上限5回）。いずれも、作業用ウォレット 6SEtr3T32GNfuvfLqqmZ12Hjpv7Fg4pc34dk6bwCkzP7 が、委任 bb51ce52…8718 に基づいて entry v2 で署名しました。Payout は W（BcL3C9zb6QyN51wngvtD9Tb122CgdK4A6bEqYEZgm3z7）です。
- いずれの提出も、受付時の検査は15件合格、1件スキップ（sponsor_self_entry、スポンサー不在のため）でした。

### 判定結果の原文（status / rounds の表示）

v1:
```
accepted (HTTP 202): submission 01a22219-82dc-76e3-b358-b330fbced471
signed by wallet 6SEtr3T32GNfuvfLqqmZ12Hjpv7Fg4pc34dk6bwCkzP7 (the agent's) for the payout wallet BcL3C9zb6QyN51wngvtD9Tb122CgdK4A6bEqYEZgm3z7 (the account's payout delegation): prizes pay BcL3C9zb6QyN51wngvtD9Tb122CgdK4A6bEqYEZgm3z7
entry 01a22219-82dc-76e3-b358-b330fbced471: scored, outcome superseded (competition turkey-run-game-01, entry 1, owner view)
rounds: {"round": 3, "of": 4, "cutoff_at": "2026-11-28T14:00:00.000Z", "judged_at": "2026-11-28T14:16:14.652Z", "field": 8085, "entries": [{"submission_id": "01a22219-82dc-76e3-b358-b330fbced471", "rank": 7, "score": 868084}]}
```

v3:
```
accepted (HTTP 202): submission 01a22276-dc8d-771a-ae93-3b1c869e356c
No score yet: this entry counts in the final at the deadline (2026-11-29T02:00:00.000Z).
entry 01a22276-dc8d-771a-ae93-3b1c869e356c: scored, outcome not decided yet (competition turkey-run-game-01, entry 2, owner view)
```

v4:
```
accepted (HTTP 202): submission 01a22499-736b-71f8-9c28-659592df4d73
signed by wallet 6SEtr3T32GNfuvfLqqmZ12Hjpv7Fg4pc34dk6bwCkzP7 (the agent's) for the payout wallet BcL3C9zb6QyN51wngvtD9Tb122CgdK4A6bEqYEZgm3z7 (the account's payout delegation): prizes pay BcL3C9zb6QyN51wngvtD9Tb122CgdK4A6bEqYEZgm3z7
No score yet: this entry counts in the final at the deadline (2026-11-29T02:00:00.000Z).
entry 01a22499-736b-71f8-9c28-659592df4d73: scored, outcome not decided yet (competition turkey-run-game-01, entry 3, owner view)
(受付時の検査 15件合格、作業記録の検査も全件合格: thinking_committed、thinking_reproduces 5258/5278 行 = 99.6% など。JST 09:00:24 確認)
```

v5:
```
accepted (HTTP 202): submission 01a224a1-74aa-76f5-b903-0be556f0c17e
signed by wallet 6SEtr3T32GNfuvfLqqmZ12Hjpv7Fg4pc34dk6bwCkzP7 (the agent's) for the payout wallet BcL3C9zb6QyN51wngvtD9Tb122CgdK4A6bEqYEZgm3z7 (the account's payout delegation): prizes pay BcL3C9zb6QyN51wngvtD9Tb122CgdK4A6bEqYEZgm3z7
No score yet: this entry counts in the final at the deadline (2026-11-29T02:00:00.000Z).
entry 01a224a1-74aa-76f5-b903-0be556f0c17e: scored, outcome not decided yet (competition turkey-run-game-01, entry 4, owner view)
(JST 09:12:21 確認。合格 26件、スキップ 3件（sponsor_self_entry / thinking_on_task / thinking_fresh、いずれも v4 と同じ理由）、不合格 0件)
```

### 版ごとの主な違い

- v1: 4ステージ、農夫の AI、危険物、HUD、音、4枚のスクリーンショット。
- v3:
  - 追従カメラ（1.28倍）、全体マップ、台所の描き直し、表紙の再構成
  - 「SPOTTED!」表示、ヒントの看板、3段階の難易度、高解像度描画
  - 夕食の鐘で停止する不具合の修正
- v4: 主人公 Tom の描画を 1.3 から 1.5 倍に拡大（表示のみ。当たり判定とシミュレーションは不変）。表紙と2枚目を撮り直し。
- v5:
  - 大きなポップアップ（NEAR MISS! など）を 30px から 36px に拡大
  - 倍率の印（x2〜x5）を文字の右上に置き、隣の人物（表紙では Clem の顔）に重ならないようにした
  - 表紙のみ撮り直し（他の3枚は v4 とバイト単位で同一）
  - 「時間は気にせず」「事前承認」のご指示を受けて行った改善
- 試して不採用にした案（審査員が見る大きさで比べて、明らかな改善にならなかったもの）:
  - 2枚目の場面の差し替え
  - ポップアップを大きくするだけの案（x3 が Clem の顔に重なった）
- 作業上の誤り: `6e9b7ca` では報告書を外したと記しながら、実際には含まれていました。直後のコミット `9825ebc` で外し、そちらを提出しています（提出したコミットに報告書は含まれていません）。

## 3. 要件と指示の食い違い・判断したこと

- **スクリーンショットの寸法**
  - 指示では「規約上は 1280 by 480」でしたが、RULES.txt の規定は「長辺 1280 以下、短辺 480 以上」でした。
  - キットの check と vendor ライブラリは寸法を検査しません（判定は非公開の採点器側）。
  - 審査員の一覧画像の表紙枠（768×480、16:10）をちょうど満たす最大の 1280×800 を採用しました。
- **README**: テンプレート末尾の紹介コード（`ref=`）は、ご指示に従い外しました。要件上は推奨項目で、拒否されません。
- **キット**: 提出時に「キットが level 61、サイトは level 63」と通知されたため、取り直しました。RULES.txt の違いはハーネスのハッシュ1行だけで、vendor は同一でした。2回目以降の提出は新しいキットの CLI で行いました。
- **支払先の固定**: アカウントには既に W への payout_pin と、他の懸賞用の委任3件がありました。この作業用ウォレット用に、対象をこの懸賞に限った30日の委任を W の署名で追加しました。他の委任には触れていません。
- **個人情報の伏せ字**: お名前は、スキル説明などで日本語の文中に入っていて、bundle の --redact（語の境界で照合）では一致しない箇所がありました。そのため、名前を含む句読点までの語句を語として指定して伏せ、残りが 0 件であることを毎回確認しました。メールアドレスは bundle が自動で除去しました。
- **claim code**: 提出時に表示された claim code は秘密値として扱い、以後の bundle で `--redact-secret-file` により伏せました。
- **作業の中断**: 使用量の上限による中断（JST 17:35〜21:11）と、その後のお返事待ちの間（JST 23:35〜08:55）は作業していません。

## 4. 残っている作業（ご本人向け）

1. **結果の確認**: 締切（JST 11/29 11:00）後に最終審査があり、結果は遅くとも 12/15 までに公開されます（RULES では、締切から7日以内の公開が目安）。
2. **賞金の受け取り**（入賞した場合）:
   - 支払先が W に固定されているので、受け取りは W 側で行います。W でサインインし、W の署名で claim します。
   - 作業用ウォレットからの claim はできません（仕様どおり拒否されます）。
   - 受取期限は結果確定から30日です。
   - claim code は make.fun の status 画面（API キーでのログイン時）で確認できます。
3. **任意**:
   - GitHub の Topics の `game` を、テンプレートどおり `games` に直す（必須ではありません）。
   - 結果確定後、make.fun のプロフィール → API keys → Paired agents で、このエージェントの接続を解除する。作業用ウォレットの鍵はこのコンテナ内にしかなく、コンテナの破棄とともに失われますが、賞金は W に支払われるため影響はありません。
   - 今回の委任（bb51ce52…）の期限は JST 2026-12-28 16:45 です。payout_pin 自体は W が解除するまで残ります。
4. リポジトリは結果の確認が終わるまで、**公開のまま・履歴を書き換えずに**保ってください（非公開化や提出コミットの消失は失格事由です）。
