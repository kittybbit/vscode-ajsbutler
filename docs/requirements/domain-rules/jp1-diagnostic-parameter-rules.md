<!-- markdownlint-disable MD033 -->

# ドメイン規則: JP1 の診断対象パラメーター

<a id="domain-rules-jp1-diagnostic-parameters"></a>

<a id="purpose"></a>

## 目的

AJS 定義診断のユースケースが現在保証する JP1/AJS3 Version 13 のパラメーター規則を定義する。
以下の各 `JP1-PARAM-*` ID は本書に一つの規範的な本文を持つ。

日立の公式 JP1/AJS3 Version 13 Command Reference を規範とする。
実装との差異によってこれらの規則を変更せず、独立した実行時適合性の作業で扱う。

<a id="file-monitoring"></a>

## ファイル監視

### `JP1-PARAM-FILE-MONITOR-CONDITION-001`

- ファイル監視およびリカバリーファイル監視ジョブ（`flwj`、`rflwj`）の `flwc` に適用する。
- 監視条件の形式は `c[:d[:{s|m}]]`。サイズ変更監視（`s`）と更新時刻監視（`m`）は排他的である。
- 省略時は `flwc=c` を使用する。他のユニット種別には規則を適用しない。
- 根拠: [Command Reference 5.2.10](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0225.HTM).

### `JP1-PARAM-FILE-MONITOR-OUTPUT-001`

- `flwj` と `rflwj` の `flco` に適用する。
- 実効 `flwc` が作成監視（`c`）を含む場合のみ `flco` は有効となる。
  省略時の `flwc` は `c`、`flco` は `n`。
- 根拠: [Command Reference 5.2.10](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0225.HTM).

<a id="job-end-judgment-and-retry"></a>

## ジョブ終了判定とリトライ

これらの規則は UNIX、PC、リカバリー UNIX、リカバリー PC、カスタム、
リカバリーカスタム、QUEUE、リカバリー QUEUE ジョブ
（`j`、`pj`、`rj`、`rp`、`cj`、`rcj`、`qj`、`rq`）に適用する。

### `JP1-PARAM-RETRY-ABR-DEPENDENCY-001`

- 実効終了判定 `jd` の既定値は `cod`、自動リトライ `abr` の既定値は `n`。
- `abr=y` には `jd=cod` が必要である。明示した各 `rjs`、`rje`、`rec`、`rei` には
  `jd=cod` と `abr=y` の両方が必要となる。
- 根拠:
  - [Command Reference 5.2.6](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0221.HTM)
  - [Command Reference 5.2.7](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0222.HTM)

### `JP1-PARAM-JOB-END-RANGE-001`

- 明示した `wth` と `tho` は十進数 `0..2147483647`。
- 明示した `rjs` と `rje` は十進数 `1..4294967295`、`rec` は `1..12`、
  `rei` は `1..10` 分。
- 根拠:
  - [Command Reference 5.2.6](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0221.HTM)
  - [Command Reference 5.2.7](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0222.HTM)

### `JP1-PARAM-JOB-END-THRESHOLD-001`

- 実効値が `jd=cod` で、明示された両しきい値が有効な数値の場合のみ適用する。
- `wth` は `tho` 未満でなければならない。いずれかのしきい値を省略しても順序違反は発生しない。
- 根拠:
  - [Command Reference 5.2.6](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0221.HTM)
  - [Command Reference 5.2.7](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0222.HTM)

<a id="schedule-rules"></a>

## スケジュール規則

これらの規則はジョブグループとジョブネット（`g`、`n`）のスケジュールパラメーターに適用する。
省略されたスケジュール規則番号は規則 `1` となり、例外が明示されない限り明示的な規則番号は
`1..144` とする。

### `JP1-PARAM-SCHEDULE-RANGE-001`

- `ln`: ネストしたジョブネットの値は `1..144`。ルートユニットでの `ln` は無視する。
- `st`: 任意の `+`、時間は `00..47`、分は `00..59`。
- `cy=(n,u)`: `y=1..9`、`m=1..12`、`w=1..5` または `d=1..31`。
- `shd`: `1..31` 日。
- `cftd`: `no`、`be[,n[,N]]` または `af[,n[,N]]`、あるいは `db[,n]` または `da[,n]`。
  指定された各 `n` または `N` は `1..31`。
- `sy` と `ey`: `00:00..47:59` または `M`、`C`、`U` に `1..2879` 分が続く形式。
- `wc`: `no`、`un` または `1..999`。
  `wt`: `no`、`un`、`00:00..47:59` または `1..2879` 分。
- 根拠: [Command Reference 5.2.4](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0219.HTM).

### `JP1-PARAM-SCHEDULE-WEEKLY-DAY-001`

- `cy=(n,w)` と `sd` が同じスケジュール規則番号を持つ場合に適用する。
- その `sd` には運用日（`*`）または休業日（`@`）を意味する指定を使用しない。
- 根拠: [Command Reference 5.2.4](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0219.HTM).

### `JP1-PARAM-SCHEDULE-START-DATE-001`

- `sd` は規則 `1..144` を使用する。`sd=0,ud` のみ規則 `0` を使用できる。
- 明示した年は `1994..SCHEDULELIMIT`。本契約では既定の `SCHEDULELIMIT=2036` を使用する。
  明示した月は `1..12`。
- 暦の日付は選択月の有効な日とし、月指定のない日は `1..31`。
  相対日・運用日・休業日は `1..35`。逆方向のオフセットは `0` から直前の最後の有効な日まで、
  または相対日・運用日・休業日の形式では `0..34`。曜日の出現順は `1..5` または `b`。
- `en` と `ud` は月指定を取らない。`ud` には明示的な規則 `0` が必要となる。
- 根拠: [Command Reference 5.2.4](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0219.HTM).

<a id="jp1-event-sending"></a>

## JP1 イベント送信

これらの規則は JP1 イベント送信およびリカバリー JP1 イベント送信ジョブ
（`evsj`、`revsj`）に適用する。

### `JP1-PARAM-EVENT-ARRIVAL-HOST-001`

- 実効 `evsrt` の既定値は `n`。
- `evsrt=y` の場合は明示的な宛先ホスト `evhst` が必要となる。
- 根拠: [Command Reference 5.2.17](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0232.HTM).

### `JP1-PARAM-EVENT-ARRIVAL-RANGE-001`

- 明示した `evspl` は十進数 `3..600` 秒。
- 明示した `evsrc` は十進数 `0..999` 回。
- 根拠: [Command Reference 5.2.17](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0232.HTM).

### `JP1-PARAM-EVENT-SEND-ID-RANGE-001`

- 明示した `evsid` は 1 ～ 8 桁の十六進数。
- 値は `00000000..00001FFF` または `7FFF8000..7FFFFFFF`。
- 根拠: [Command Reference 5.2.17](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0232.HTM).

<a id="jp1-event-reception-monitoring"></a>

## JP1 イベント受信監視

これらの規則は JP1 イベント受信監視およびリカバリージョブ（`evwj`、`revwj`）に適用する。

### `JP1-PARAM-EVENT-RECEIVE-SCOPE-001`

- 明示した `evesc` は `no` または十進数 `1..720` 分。
- 省略時は `no`。
- 根拠: [Command Reference 5.2.9](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0224.HTM).

### `JP1-PARAM-EVENT-RECEIVE-FORMAT-001`

- 明示した `evwid` は `:` で区切られた二つの十六進数イベント ID 値であり、それぞれ
  `00000000..FFFFFFFF` の範囲にある。
- 明示した `evipa` は四つの十進数オクテットを持ち、それぞれ `0..255`。
- 根拠: [Command Reference 5.2.9](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0224.HTM).

### `JP1-PARAM-EVENT-RECEIVE-NUMERIC-ID-001`

- 明示した各 `evuid`、`evgid`、`evpid` は符号付き十進数 `-1..9999999999`。
- 根拠: [Command Reference 5.2.9](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0224.HTM).

### `JP1-PARAM-EVENT-RECEIVE-FILTER-001`

- 明示した引用符内の `evusr` と `evgrp` の内容は `1..20` バイト、
  明示した引用符内の `evwms` と `evdet` の内容は `1..1024` バイト。
- `evwfr` は `optional-extended-attribute-name:"value"` の形式とする。
  各明示値は空でなく、繰り返されたすべての定義は標準形式
  `evwfr=optional-extended-attribute-name:"value";` で測定した合計が最大 `2048` バイト。
  パラメーターキー、`=`、末尾の `;` を合計制限に含め、インデントと改行を含めない。
- `evtmc` は `n`、`a`、`n:"file-name"`、`a:"file-name"`、
  `d:"file-name"`、`b:"file-name"` のいずれか。ファイル名の内容は `1..256` バイト。
- 根拠: [Command Reference 5.2.9](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0224.HTM).

### `JP1-PARAM-EVENT-RECEIVE-TIMEOUT-001`

- 明示した `etm` は十進数 `1..1440` 分、`ha` は `y` または `n`、
  `ets` は `kl`、`nr`、`wr` または `an`。
- 省略時の値は `ha=n` と `ets=kl`。`etm`、`ha`、`ets` は起動条件内のジョブでは無効。
- 根拠: [Command Reference 5.2.9](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0224.HTM).

<a id="shared-event-and-wait-values"></a>

## イベント・待ち合わせの共通値

### `JP1-PARAM-EVENT-HOST-LENGTH-001`

- `evsj`、`revsj`、`evwj`、`revwj` で明示した `evhst` は `1..255` バイト。
- イベント受信の `evhst` では正規表現またはマクロ変数を使用できる。
  明示した値にもバイト制限を適用する。
- 根拠:
  - [Command Reference 5.2.9](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0224.HTM)
  - [Command Reference 5.2.17](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0232.HTM)

### `JP1-PARAM-WAIT-ETS-VALUE-001`

- ファイル監視および実行間隔制御ジョブ（`flwj`、`rflwj`、`tmwj`、`rtmwj`）で明示した
  `ets` は `kl`、`nr`、`wr`、`an` のいずれか。
- 省略時は `kl`。
- 根拠:
  - [Command Reference 5.2.10](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0225.HTM)
  - [Command Reference 5.2.16](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0231.HTM)

### `JP1-PARAM-WAIT-FD-CONTEXT-001`

- `flwj`、`rflwj`、`tmwj`、`rtmwj`、`evwj`、`revwj` で明示した `fd` は十進数 `1..1440` 分。
- `fd` は起動条件内のジョブでは無効となる。
- 根拠:
  - [Command Reference 5.2.9](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0224.HTM)
  - [Command Reference 5.2.10](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0225.HTM)
  - [Command Reference 5.2.16](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0231.HTM)

<a id="execution-interval-control"></a>

## 実行間隔制御

これらの規則は実行間隔制御およびリカバリージョブ（`tmwj`、`rtmwj`）に適用する。

### `JP1-PARAM-INTERVAL-CONTROL-RANGE-001`

- 明示した `tmitv` は十進数 `1..1440` 分。
- 明示した `etn` は `y` または `n`。省略時は `n`。
- 根拠: [Command Reference 5.2.16](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0231.HTM).

### `JP1-PARAM-INTERVAL-CONTROL-END-CONTEXT-001`

- `etn=y` は、実行間隔制御ジョブが起動条件内で定義される場合にのみ有効となる。
- 根拠: [Command Reference 5.2.16](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0231.HTM).

<a id="shared-string-and-transfer-file-forms"></a>

## 文字列・転送ファイルの共通形式

### `JP1-PARAM-STRING-FAMILY-CONSTRAINT-001`

- `flwj` と `rflwj` では明示した `flwf` は `1..255` バイト、
  明示した `flwi` は十進数 `1..600` 秒。
- 実効 `flwi` が `1..9` の場合、`flwf` 内のワイルドカード `*` は無効。
  `flwi` の省略時は `60`。
- 根拠: [Command Reference 5.2.10](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0225.HTM).

### `JP1-PARAM-TRANSFER-FILE-FORM-001`

- UNIX・PC、リカバリー UNIX・PC、UNIX カスタム、リカバリー UNIX カスタム、
  QUEUE、リカバリー QUEUE ジョブの `ts1..ts4` と `td1..td4` に適用する。
- 各明示値は引用符で囲まれた転送ファイル値または対応する明示的なマクロ変数形式。
  未対応の引用符なしの値は無効となる。
- マクロ変数形式は QUEUE とリカバリー QUEUE ジョブ、キューイング属性 `jty=q` が有効な
  UNIX・PC とそのリカバリージョブ、UNIX カスタムとリカバリー UNIX カスタムジョブで許容する。
  転送パラメーターは PC カスタムジョブでは無効となる。
- 根拠:
  - [Command Reference 5.2.6](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0221.HTM)
  - [Command Reference 5.2.7](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0222.HTM)
  - [Command Reference 5.2.24](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0239.HTM)

### `JP1-PARAM-TRANSFER-FILE-PATH-001`

- 明示した各 `tsN` と `tdN` は `1..511` バイト。
- 引用符で囲まれた `tsN` は UNIX の絶対パス、Windows のルートからのパス、
  または Windows のドライブ指定付きパス。明示した `tdN` には対応する `tsN` が必要である。
- QUEUE 以外の対象ジョブでは明示した `topN` にも対応する `tsN` が必要となる。
- 根拠:
  - [Command Reference 5.2.6](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0221.HTM)
  - [Command Reference 5.2.7](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0222.HTM)
  - [Command Reference 5.2.24](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0239.HTM)

### `JP1-PARAM-STRING-MACRO-ALLOWANCE-001`

- `tsN` または `tdN` の対応済み明示マクロ変数形式では、引用符や文字どおりの絶対パスの
  不在を理由として拒否しない。
- イベント受信の `evusr`、`evgrp`、`evhst`、`evwms`、`evdet`、`evwfr` で明示的に
  許可される正規表現は正規表現構文を使用するという理由だけで拒否しない。
  各パラメーター群固有の形式とバイト制限は引き続き適用する。
- 根拠:
  - [Command Reference 5.2.9](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0224.HTM)
  - [Command Reference 5.2.6](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0221.HTM)
  - [Command Reference 5.2.7](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0222.HTM)
  - [Command Reference 5.2.24](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0239.HTM)

<a id="exclusions"></a>

## 除外事項

互換 ISAM 固有の解釈は対応契約の範囲外である。
上記の規則は JP1/AJS3 マニュアルの全パラメーターの完全な診断網羅性を保証しない。
記載されていない規則の診断がない場合も、その定義が当該規則について妥当とは限らない。
