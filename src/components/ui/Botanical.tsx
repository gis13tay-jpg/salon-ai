/**
 * Botanical SVG Illustrations
 * 参考: flower-reference.jpg
 *
 * 設計方針:
 * - SVG内部は「濃い色」で描画（#C06080 など）
 * - 透過は呼び出し側の div.style.opacity で制御
 * - クリーム背景(#F5F0EB)で 12-16% opacity → はっきりと視認できる
 *
 * 呼び出し例:
 *   <div style={{ opacity: 0.14 }} className="absolute ...">
 *     <PeonyLarge className="w-72 h-72" />
 *   </div>
 */

// ═══════════════════════════════════════════════════════════════
//  牡丹/バラ — 5層の花びら、参考画像「右上の大輪ピンク花」
// ═══════════════════════════════════════════════════════════════
export function PeonyLarge({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 300" className={className} fill="none"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g transform="translate(150,150)">

        {/* ── 第1層: 8枚の最外側花びら ── */}
        {[0,45,90,135,180,225,270,315].map(r => (
          <g key={`p1-${r}`} transform={`rotate(${r})`}>
            <path
              d="M0,-102 C36,-95 58,-62 52,-24 C46,14 24,34 0,38 C-24,34 -46,14 -52,-24 C-58,-62 -36,-95 0,-102Z"
              fill="#D87888" stroke="#C06070" strokeWidth="0.8"
            />
            {/* 花びら中央の脈 */}
            <line x1="0" y1="-94" x2="0" y2="30" stroke="#C06070" strokeWidth="0.5" opacity="0.5"/>
            <line x1="12" y1="-80" x2="10" y2="28" stroke="#C06070" strokeWidth="0.3" opacity="0.3"/>
            <line x1="-12" y1="-80" x2="-10" y2="28" stroke="#C06070" strokeWidth="0.3" opacity="0.3"/>
          </g>
        ))}

        {/* ── 第2層: 8枚、22.5° オフセット ── */}
        {[22,67,112,157,202,247,292,337].map(r => (
          <g key={`p2-${r}`} transform={`rotate(${r})`}>
            <path
              d="M0,-80 C27,-74 42,-48 38,-16 C34,16 17,29 0,32 C-17,29 -34,16 -38,-16 C-42,-48 -27,-74 0,-80Z"
              fill="#CC6878" stroke="#B85868" strokeWidth="0.7"
            />
            <line x1="0" y1="-73" x2="0" y2="24" stroke="#B85868" strokeWidth="0.4" opacity="0.4"/>
          </g>
        ))}

        {/* ── 第3層: 7枚 ── */}
        {[0,51,103,154,205,257,308].map(r => (
          <g key={`p3-${r}`} transform={`rotate(${r})`}>
            <path
              d="M0,-58 C19,-53 30,-34 26,-10 C22,14 11,23 0,26 C-11,23 -22,14 -26,-10 C-30,-34 -19,-53 0,-58Z"
              fill="#C25870" stroke="#A84860" strokeWidth="0.6"
            />
          </g>
        ))}

        {/* ── 第4層: 6枚 ── */}
        {[0,60,120,180,240,300].map(r => (
          <g key={`p4-${r}`} transform={`rotate(${r})`}>
            <path
              d="M0,-40 C13,-37 20,-23 17,-7 C14,9 6,16 0,18 C-6,16 -14,9 -17,-7 C-20,-23 -13,-37 0,-40Z"
              fill="#B84868" stroke="#A03858" strokeWidth="0.6"
            />
          </g>
        ))}

        {/* ── 第5層: 5枚（最内側、カップ状） ── */}
        {[36,108,180,252,324].map(r => (
          <g key={`p5-${r}`} transform={`rotate(${r})`}>
            <path
              d="M0,-26 C8,-24 13,-15 10,-4 C7,7 2,12 0,13 C-2,12 -7,7 -10,-4 C-13,-15 -8,-24 0,-26Z"
              fill="#A83860" stroke="#903050" strokeWidth="0.5"
            />
          </g>
        ))}

        {/* ── 花芯 ── */}
        <circle r="18" fill="#902848"/>
        <circle r="11" fill="#781840"/>

        {/* ── おしべ（12本）── */}
        {[0,30,60,90,120,150,180,210,240,270,300,330].map(r => {
          const a = (r * Math.PI) / 180
          return (
            <g key={`st-${r}`}>
              <line
                x1={Math.sin(a)*8} y1={-Math.cos(a)*8}
                x2={Math.sin(a)*17} y2={-Math.cos(a)*17}
                stroke="#D4A030" strokeWidth="1" strokeLinecap="round"
              />
              <circle cx={Math.sin(a)*17} cy={-Math.cos(a)*17} r="2" fill="#C89020"/>
            </g>
          )
        })}
      </g>
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════
//  ラベンダー/リラの大輪花 — 参考画像「左下のラベンダー色の花」
// ═══════════════════════════════════════════════════════════════
export function LavenderBloom({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 280 280" className={className} fill="none"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g transform="translate(140,140)">

        {/* ── 外側6枚（幅広花びら） ── */}
        {[0,60,120,180,240,300].map(r => (
          <g key={`lv1-${r}`} transform={`rotate(${r})`}>
            <path
              d="M0,-96 C40,-90 65,-55 60,-14 C55,24 28,46 0,52 C-28,46 -55,24 -60,-14 C-65,-55 -40,-90 0,-96Z"
              fill="#8860B0" stroke="#7050A0" strokeWidth="0.8"
            />
            <line x1="0" y1="-88" x2="0" y2="42" stroke="#7050A0" strokeWidth="0.5" opacity="0.4"/>
            <line x1="15" y1="-75" x2="12" y2="38" stroke="#7050A0" strokeWidth="0.3" opacity="0.25"/>
            <line x1="-15" y1="-75" x2="-12" y2="38" stroke="#7050A0" strokeWidth="0.3" opacity="0.25"/>
          </g>
        ))}

        {/* ── 内側6枚（30° オフセット、やや小さい） ── */}
        {[30,90,150,210,270,330].map(r => (
          <g key={`lv2-${r}`} transform={`rotate(${r})`}>
            <path
              d="M0,-66 C26,-61 42,-36 38,-8 C34,18 18,32 0,36 C-18,32 -34,18 -38,-8 C-42,-36 -26,-61 0,-66Z"
              fill="#7A58AA" stroke="#6448A0" strokeWidth="0.7"
            />
          </g>
        ))}

        {/* ── 花芯 ── */}
        <circle r="22" fill="#6040A0"/>
        <circle r="14" fill="#503090"/>
        <circle r="7" fill="#402080"/>

        {/* おしべ */}
        {[0,45,90,135,180,225,270,315].map(r => {
          const a = (r * Math.PI) / 180
          return (
            <g key={`lst-${r}`}>
              <line
                x1={Math.sin(a)*7} y1={-Math.cos(a)*7}
                x2={Math.sin(a)*18} y2={-Math.cos(a)*18}
                stroke="#F0D060" strokeWidth="1.2" strokeLinecap="round"
              />
              <circle cx={Math.sin(a)*18} cy={-Math.cos(a)*18} r="2.2" fill="#E0B030"/>
            </g>
          )
        })}
      </g>
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════
//  白いマグノリア — 参考画像「中央の白い5弁花」
// ═══════════════════════════════════════════════════════════════
export function MagnoliaMedium({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 160" className={className} fill="none"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g transform="translate(80,80)">
        {/* 5枚の花びら */}
        {[0,72,144,216,288].map(r => (
          <g key={`mag-${r}`} transform={`rotate(${r})`}>
            <path
              d="M0,-62 C22,-58 34,-38 30,-12 C26,14 12,24 0,27 C-12,24 -26,14 -30,-12 C-34,-38 -22,-58 0,-62Z"
              fill="#C8A888" stroke="#A88868" strokeWidth="0.8"
            />
            {/* 中央の脈 */}
            <line x1="0" y1="-56" x2="0" y2="20" stroke="#A88868" strokeWidth="0.5" opacity="0.5"/>
            {/* 左右の脈 */}
            <path d="M0,-45 C8,-30 12,-10 8,15" stroke="#A88868" strokeWidth="0.35" fill="none" opacity="0.4"/>
            <path d="M0,-45 C-8,-30 -12,-10 -8,15" stroke="#A88868" strokeWidth="0.35" fill="none" opacity="0.4"/>
          </g>
        ))}
        {/* 花芯 */}
        <circle r="16" fill="#C89040"/>
        <circle r="9" fill="#B07830"/>
        {/* おしべ */}
        {[0,45,90,135,180,225,270,315].map(r => {
          const a = (r * Math.PI) / 180
          return (
            <g key={r}>
              <line
                x1={Math.sin(a)*5} y1={-Math.cos(a)*5}
                x2={Math.sin(a)*13} y2={-Math.cos(a)*13}
                stroke="#E8C040" strokeWidth="1" strokeLinecap="round"
              />
              <circle cx={Math.sin(a)*13} cy={-Math.cos(a)*13} r="1.8" fill="#D0A020"/>
            </g>
          )
        })}
      </g>
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════
//  見出し用 小花アイコン（インライン・16-20px）
// ═══════════════════════════════════════════════════════════════
export function SmallFlowerIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g transform="translate(10,10)">
        {/* 6枚の花びら */}
        {[0,60,120,180,240,300].map(r => (
          <path key={r}
            transform={`rotate(${r})`}
            d="M0,-7.5 C2.8,-7.5 4.5,-4 4.5,0 C4.5,0 2.8,0 0,0 C-2.8,0 -4.5,0 -4.5,0 C-4.5,-4 -2.8,-7.5 0,-7.5Z"
            fill="currentColor" opacity="0.85"
          />
        ))}
        <circle r="2.2" fill="currentColor"/>
      </g>
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════
//  サイドバー用 フラワーオーナメント区切り線
// ═══════════════════════════════════════════════════════════════
export function FlowerDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 28" className={className} fill="none"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* 左ライン */}
      <line x1="4" y1="14" x2="85" y2="14" stroke="#C9A96E" strokeWidth="0.8"
        strokeDasharray="none" opacity="0.6"/>
      {/* 左グラデ部分 */}
      <line x1="85" y1="14" x2="98" y2="14" stroke="#C9A96E" strokeWidth="0.6" opacity="0.4"/>

      {/* ── 中央の花（9枚花びら） ── */}
      <g transform="translate(110,14)">
        {[0,40,80,120,160,200,240,280,320].map(r => (
          <path key={r}
            transform={`rotate(${r})`}
            d="M0,-8.5 C3,-8.5 5,-5 5,0 C5,3 3,5 0,5 C-3,5 -5,3 -5,0 C-5,-5 -3,-8.5 0,-8.5Z"
            fill="#C9A96E" opacity="0.75"
          />
        ))}
        <circle r="3" fill="#9E7845"/>
      </g>

      {/* 右部分 */}
      <line x1="122" y1="14" x2="135" y2="14" stroke="#C9A96E" strokeWidth="0.6" opacity="0.4"/>
      <line x1="135" y1="14" x2="216" y2="14" stroke="#C9A96E" strokeWidth="0.8" opacity="0.6"/>

      {/* 小さなダイヤ装飾 */}
      <rect x="52" y="11" width="6" height="6" rx="0" fill="none"
        stroke="#C9A96E" strokeWidth="0.6" opacity="0.4" transform="translate(52,14) rotate(45) translate(-52,-14)"/>
      <rect x="162" y="11" width="6" height="6" rx="0" fill="none"
        stroke="#C9A96E" strokeWidth="0.6" opacity="0.4" transform="translate(162,14) rotate(45) translate(-162,-14)"/>
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════
//  カード角装飾 — 枝から伸びる花の線画
// ═══════════════════════════════════════════════════════════════
export function FloralCorner({
  className = "",
  flip = false,
}: {
  className?: string
  flip?: boolean
}) {
  return (
    <svg
      viewBox="0 0 90 90"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={flip ? { transform: "scaleX(-1)" } : {}}
    >
      {/* 枝 */}
      <path d="M2,88 C20,65 48,48 82,5"
        stroke="#A87858" strokeWidth="1.4" strokeLinecap="round" fill="none"/>
      <path d="M28,66 C18,54 10,42 5,30"
        stroke="#A87858" strokeWidth="1" strokeLinecap="round"/>
      <path d="M55,40 C65,34 72,24 78,14"
        stroke="#A87858" strokeWidth="1" strokeLinecap="round"/>

      {/* 枝先の花1（ピンク、大きめ） */}
      <g transform="translate(82,5)">
        {[0,72,144,216,288].map(r => (
          <path key={r}
            transform={`rotate(${r})`}
            d="M0,-10 C3.5,-10 6,-6 6,0 C6,4 3.5,7 0,8 C-3.5,7 -6,4 -6,0 C-6,-6 -3.5,-10 0,-10Z"
            fill="#D07088" stroke="#B85870" strokeWidth="0.5"
          />
        ))}
        <circle r="3.5" fill="#C89030"/>
      </g>

      {/* 枝先の花2（ラベンダー） */}
      <g transform="translate(5,30)">
        {[0,72,144,216,288].map(r => (
          <path key={r}
            transform={`rotate(${r})`}
            d="M0,-8 C2.8,-8 4.5,-4.5 4.5,0 C4.5,3.5 2.8,6 0,7 C-2.8,6 -4.5,3.5 -4.5,0 C-4.5,-4.5 -2.8,-8 0,-8Z"
            fill="#9068B8" stroke="#7850A0" strokeWidth="0.5"
          />
        ))}
        <circle r="2.8" fill="#C89030"/>
      </g>

      {/* 枝先の花3（小さな白花） */}
      <g transform="translate(78,14)">
        {[0,72,144,216,288].map(r => (
          <path key={r}
            transform={`rotate(${r})`}
            d="M0,-6 C2,-6 3.5,-3.5 3.5,0 C3.5,2.5 2,4.5 0,5 C-2,4.5 -3.5,2.5 -3.5,0 C-3.5,-3.5 -2,-6 0,-6Z"
            fill="#C8A888" stroke="#A88868" strokeWidth="0.4"
          />
        ))}
        <circle r="2" fill="#D0A030"/>
      </g>

      {/* 蕾 */}
      <g transform="translate(20,74)">
        <ellipse rx="3" ry="5" fill="#D07088"/>
        <path d="M0,4 C-2,2 -2,-2 0,-5" stroke="#7A9050" strokeWidth="0.7"/>
      </g>
      <g transform="translate(42,50)">
        <ellipse rx="2.5" ry="4" fill="#9068B8"/>
        <path d="M0,3 C-1.5,1 -1.5,-2 0,-4" stroke="#7A9050" strokeWidth="0.6"/>
      </g>

      {/* 葉 */}
      <g transform="translate(35,58) rotate(-35)">
        <path d="M0,0 C7,-12 14,-10 12,2 C10,12 3,12 0,0Z" fill="#7A9050" opacity="0.8"/>
        <line x1="0" y1="0" x2="6" y2="-6" stroke="#607838" strokeWidth="0.4" opacity="0.6"/>
      </g>
      <g transform="translate(62,26) rotate(20)">
        <path d="M0,0 C6,-10 12,-8 10,2 C8,10 2,10 0,0Z" fill="#7A9050" opacity="0.8"/>
      </g>
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════
//  縦枝＋花 — サイドバー背景用
// ═══════════════════════════════════════════════════════════════
export function BlossomBranchVertical({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 240" className={className} fill="none"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* 主枝 */}
      <path d="M40,235 C38,200 42,165 38,128 C34,92 40,58 38,28 C37,15 38,5 39,2"
        stroke="#A87858" strokeWidth="1.6" strokeLinecap="round"/>
      {/* 枝分かれ */}
      <path d="M38,185 C28,170 18,156 10,140"
        stroke="#A87858" strokeWidth="1.1" strokeLinecap="round"/>
      <path d="M38,140 C50,125 58,112 64,98"
        stroke="#A87858" strokeWidth="1.1" strokeLinecap="round"/>
      <path d="M38,98 C28,84 20,72 14,60"
        stroke="#A87858" strokeWidth="1" strokeLinecap="round"/>
      <path d="M38,60 C48,48 54,36 58,24"
        stroke="#A87858" strokeWidth="1" strokeLinecap="round"/>

      {/* 牡丹系の花（左枝先） */}
      <g transform="translate(10,140)">
        {[0,60,120,180,240,300].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-12 C4,-12 7,-7 7,0 C7,5 4,9 0,10 C-4,9 -7,5 -7,0 C-7,-7 -4,-12 0,-12Z"
            fill="#D07088" stroke="#B85870" strokeWidth="0.6"
          />
        ))}
        <circle r="4" fill="#902848"/>
      </g>

      {/* ラベンダー花（右枝先） */}
      <g transform="translate(64,98)">
        {[0,72,144,216,288].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-10 C3.5,-10 6,-6 6,0 C6,4 3.5,7 0,8 C-3.5,7 -6,4 -6,0 C-6,-6 -3.5,-10 0,-10Z"
            fill="#9068B8" stroke="#7050A0" strokeWidth="0.5"
          />
        ))}
        <circle r="3.5" fill="#503090"/>
      </g>

      {/* マグノリア系（左下） */}
      <g transform="translate(14,60)">
        {[0,72,144,216,288].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-9 C3,-9 5,-5 5,0 C5,3.5 3,6 0,7 C-3,6 -5,3.5 -5,0 C-5,-5 -3,-9 0,-9Z"
            fill="#C8A888" stroke="#A88868" strokeWidth="0.5"
          />
        ))}
        <circle r="3" fill="#C89040"/>
      </g>

      {/* 小花（右上） */}
      <g transform="translate(58,24)">
        {[0,72,144,216,288].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-7 C2.5,-7 4,-4 4,0 C4,3 2.5,5 0,5.5 C-2.5,5 -4,3 -4,0 C-4,-4 -2.5,-7 0,-7Z"
            fill="#D07088" stroke="#B85870" strokeWidth="0.4"
          />
        ))}
        <circle r="2.5" fill="#C89030"/>
      </g>

      {/* 頂点の花 */}
      <g transform="translate(39,2)">
        {[0,60,120,180,240,300].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-8 C3,-8 5,-4.5 5,0 C5,3.5 3,6 0,6.5 C-3,6 -5,3.5 -5,0 C-5,-4.5 -3,-8 0,-8Z"
            fill="#9068B8" stroke="#7050A0" strokeWidth="0.4"
          />
        ))}
        <circle r="2.5" fill="#503090"/>
      </g>

      {/* 蕾 */}
      <g transform="translate(38,218)">
        <ellipse rx="3.5" ry="6" fill="#D07088"/>
        <path d="M0,5 C-2,2 -2,-2 0,-6" stroke="#7A9050" strokeWidth="0.8"/>
      </g>
      <g transform="translate(38,162)">
        <ellipse rx="3" ry="5" fill="#9068B8"/>
        <path d="M0,4 C-1.5,1 -1.5,-2 0,-5" stroke="#7A9050" strokeWidth="0.7"/>
      </g>

      {/* 葉 */}
      <g transform="translate(46,160) rotate(45)">
        <path d="M0,0 C8,-13 16,-11 13,2 C10,13 3,13 0,0Z" fill="#7A9050" opacity="0.75"/>
        <line x1="0" y1="0" x2="7" y2="-7" stroke="#607838" strokeWidth="0.5" opacity="0.5"/>
      </g>
      <g transform="translate(30,116) rotate(-40)">
        <path d="M0,0 C7,-11 14,-9 11,2 C9,11 2,11 0,0Z" fill="#7A9050" opacity="0.75"/>
      </g>
      <g transform="translate(46,75) rotate(35)">
        <path d="M0,0 C6,-9 12,-7 10,2 C8,9 2,9 0,0Z" fill="#7A9050" opacity="0.7"/>
      </g>
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════
//  横型の枝と花 — ダッシュボード区切り線
// ═══════════════════════════════════════════════════════════════
export function BlossomBranch({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 340 80" className={className} fill="none"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* 主枝 */}
      <path d="M5,58 C55,44 95,62 150,48 C205,34 250,55 335,40"
        stroke="#A87858" strokeWidth="1.5" strokeLinecap="round"/>
      {/* 上枝 */}
      <path d="M82,54 C86,40 92,26 98,14"
        stroke="#A87858" strokeWidth="1" strokeLinecap="round"/>
      <path d="M168,48 C172,36 178,22 180,10"
        stroke="#A87858" strokeWidth="1" strokeLinecap="round"/>
      <path d="M248,52 C252,40 256,28 260,16"
        stroke="#A87858" strokeWidth="1" strokeLinecap="round"/>
      {/* 下枝 */}
      <path d="M118,54 C122,64 128,72 132,78"
        stroke="#A87858" strokeWidth="0.9" strokeLinecap="round"/>

      {/* 花1（左、牡丹系ピンク） */}
      <g transform="translate(22,50)">
        {[0,60,120,180,240,300].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-11 C4,-11 7,-7 7,0 C7,5 4,8 0,9 C-4,8 -7,5 -7,0 C-7,-7 -4,-11 0,-11Z"
            fill="#D07088" stroke="#B85870" strokeWidth="0.6"/>
        ))}
        <circle r="4" fill="#902848"/>
      </g>

      {/* 花2（上枝先1、ラベンダー） */}
      <g transform="translate(98,14)">
        {[0,72,144,216,288].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-9 C3,-9 5,-5 5,0 C5,3.5 3,6.5 0,7 C-3,6.5 -5,3.5 -5,0 C-5,-5 -3,-9 0,-9Z"
            fill="#9068B8" stroke="#7050A0" strokeWidth="0.5"/>
        ))}
        <circle r="3" fill="#503090"/>
      </g>

      {/* 花3（上枝先2、クリーム/マグノリア） */}
      <g transform="translate(180,10)">
        {[0,72,144,216,288].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-9 C3,-9 5.5,-5.5 5.5,0 C5.5,4 3,7 0,7.5 C-3,7 -5.5,4 -5.5,0 C-5.5,-5.5 -3,-9 0,-9Z"
            fill="#C8A888" stroke="#A88868" strokeWidth="0.5"/>
        ))}
        <circle r="3.2" fill="#C89040"/>
      </g>

      {/* 花4（右上枝） */}
      <g transform="translate(260,16)">
        {[0,60,120,180,240,300].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-8 C3,-8 5,-4.5 5,0 C5,3.5 3,6 0,6.5 C-3,6 -5,3.5 -5,0 C-5,-4.5 -3,-8 0,-8Z"
            fill="#D07088" stroke="#B85870" strokeWidth="0.5"/>
        ))}
        <circle r="2.8" fill="#902848"/>
      </g>

      {/* 花5（右端） */}
      <g transform="translate(315,40)">
        {[0,72,144,216,288].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-9 C3.2,-9 5.5,-5 5.5,0 C5.5,4 3.2,6.5 0,7.5 C-3.2,6.5 -5.5,4 -5.5,0 C-5.5,-5 -3.2,-9 0,-9Z"
            fill="#9068B8" stroke="#7050A0" strokeWidth="0.5"/>
        ))}
        <circle r="3" fill="#503090"/>
      </g>

      {/* 下枝の花 */}
      <g transform="translate(132,78)">
        {[0,72,144,216,288].map(r => (
          <path key={r} transform={`rotate(${r})`}
            d="M0,-7 C2.5,-7 4,-3.5 4,0 C4,3 2.5,5 0,5.5 C-2.5,5 -4,3 -4,0 C-4,-3.5 -2.5,-7 0,-7Z"
            fill="#D07088" stroke="#B85870" strokeWidth="0.4"/>
        ))}
        <circle r="2.5" fill="#C89030"/>
      </g>

      {/* 蕾 */}
      <g transform="translate(60,56)"><ellipse rx="3" ry="5" fill="#D07088"/></g>
      <g transform="translate(200,50)"><ellipse rx="2.5" ry="4" fill="#9068B8"/></g>
      <g transform="translate(280,52)"><ellipse rx="2.5" ry="4" fill="#C8A888"/></g>

      {/* 葉 */}
      <g transform="translate(108,34) rotate(-30)">
        <path d="M0,0 C7,-10 13,-8 11,2 C9,10 2,10 0,0Z" fill="#7A9050" opacity="0.8"/>
      </g>
      <g transform="translate(190,28) rotate(20)">
        <path d="M0,0 C6,-9 12,-7 10,2 C8,9 2,9 0,0Z" fill="#7A9050" opacity="0.8"/>
      </g>
      <g transform="translate(270,34) rotate(-25)">
        <path d="M0,0 C7,-10 13,-8 11,2 C9,10 2,10 0,0Z" fill="#7A9050" opacity="0.75"/>
      </g>
    </svg>
  )
}
