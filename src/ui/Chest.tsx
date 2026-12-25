/** 戦利品の宝箱。閉じている → ふるえる → ふたが開いて光が出る */
export function Chest() {
  return (
    <svg className="chest" viewBox="0 0 200 180" width="190" height="171" aria-hidden>
      <g className="beam"><path d="M58 92 L8 -30 H192 L142 92 Z" fill="var(--lit)" opacity=".45" /><path d="M76 92 L52 -30 H148 L124 92 Z" fill="#fff" opacity=".6" /></g>
      {/* ふた（開くと、うしろに倒れる） */}
      <g className="lid">
        <path d="M22 88 V66 Q22 26 62 26 H138 Q178 26 178 66 V88 Z" fill="#a8642f" />
        <path d="M22 66 Q22 26 62 26 H138 Q178 26 178 66 Z" fill="#c47c3f" />
        <path d="M40 34 Q30 48 30 88 H50 Q50 46 60 26 Q48 27 40 34 Z M160 34 Q170 48 170 88 H150 Q150 46 140 26 Q152 27 160 34 Z" fill="#ffc93c" />
        <path d="M18 78 H182 V92 H18 Z" fill="#ffd84d" />
      </g>
      <g className="inside"><path d="M26 90 L36 74 H164 L174 90 Z" fill="#5a3218" /><ellipse cx="100" cy="88" rx="62" ry="13" fill="var(--lit)" /><circle cx="70" cy="84" r="9" fill="#ffd84d" /><circle cx="128" cy="85" r="8" fill="#ffd84d" /><path d="M100 66 L111 80 L100 94 L89 80 Z" fill="#fff" /></g>
      <path d="M22 90 H178 V158 Q178 168 168 168 H32 Q22 168 22 158 Z" fill="#a8642f" />
      <path d="M22 112 H178 M22 138 H178" stroke="#86491f" strokeWidth="4" />
      <path d="M30 90 H50 V168 H32 Q30 168 30 160 Z M150 90 H170 V160 Q170 168 168 168 H150 Z" fill="#ffc93c" />
      <path d="M18 90 H182 V102 H18 Z" fill="#ffd84d" />
      <g className="clasp"><rect x="82" y="78" width="36" height="42" rx="7" fill="#fff3b8" stroke="#16243a" strokeWidth="5" /><circle cx="100" cy="95" r="6" fill="#16243a" /><path d="M97 97 H103 L105 110 H95 Z" fill="#16243a" /></g>
    </svg>
  );
}
