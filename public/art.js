function art(name,key) {
  const n=name.toLowerCase()
  let bg='#e8edff', drawing=''
  if(n.includes('proyektor')){
    drawing=`<g transform="rotate(-6 120 90)">
      <rect x="35" y="110" width="18" height="13" rx="4" fill="#132243"/><rect x="181" y="110" width="18" height="13" rx="4" fill="#132243"/>
      <path d="M24 76L48 43Q51 39 62 39H188Q195 39 198 47L215 78Z" fill="#fff"/>
      <path d="M24 77H215V105Q215 118 204 118H35Q24 118 24 107Z" fill="#b0c4e0"/>
      <rect x="24" y="70" width="191" height="42" rx="10" fill="#f4f8ff"/>
      <path d="M42 84H107M42 89H107M42 94H107M42 99H107" stroke="#394664" stroke-width="3"/>
      <path d="M64 49H96M59 54H91" stroke="#c6d5ec" stroke-width="3"/>
      <circle cx="167" cy="88" r="32" fill="#9fb1d4"/><circle cx="167" cy="88" r="27" fill="#213150"/><circle cx="167" cy="88" r="21" fill="url(#lens)"/><circle cx="160" cy="81" r="6" fill="white" opacity=".75"/>
      <circle cx="122" cy="85" r="3" fill="#16ba83"/></g>`
  }else if(n.includes('tripod')){
    bg='#e1f4ed'
    drawing=`<path d="M120 35V134M121 46L69 141M119 46L171 141" stroke="#1c2b3e" stroke-width="9"/><path d="M118 38V128M118 48L71 134M121 47L166 134" stroke="#8998a6" stroke-width="3"/><path d="M118 26L178 55" stroke="#172337" stroke-width="6"/><path d="M160 46L182 57" stroke="#283952" stroke-width="10"/><path d="M96 87L120 110L144 87" stroke="#374862" stroke-width="4" fill="none"/>
    <rect x="104" y="13" width="32" height="26" rx="5" fill="#293950"/><rect x="98" y="11" width="44" height="8" rx="3" fill="#121e35"/><rect x="110" y="38" width="20" height="6" fill="#ff844c"/><rect x="105" y="44" width="30" height="13" rx="4" fill="#212e45"/>
    <path d="M87 98L82 108M153 98L158 108M120 97V108" stroke="#16263b" stroke-width="13"/>`
  }else if(n.includes('mikrofon')){
    bg='#f3eaff'
    drawing=`<g transform="rotate(50 120 83)">
      <path d="M103 54H137L130 151H110Z" fill="#1b2842"/><path d="M108 55H121L118 150H113Z" fill="#475776"/>
      <rect x="109" y="144" width="22" height="11" rx="3" fill="#111d33"/><path d="M104 72H136" stroke="#68a9ff" stroke-width="6"/>
      <circle cx="120" cy="39" r="32" fill="#394562"/><circle cx="120" cy="39" r="30" fill="url(#mesh)"/><rect x="86" y="36" width="68" height="7" rx="3" fill="#18253f"/>
      <rect x="117" y="86" width="8" height="20" rx="4" fill="#0b162a"/><circle cx="121" cy="92" r="3" fill="#8b9ebb"/></g>`
  }else if(n.includes('kamera')){
    bg='#fff0da'
    drawing=`<g transform="rotate(6 120 83)"><rect x="49" y="40" width="32" height="20" rx="5" fill="#16263d"/><path d="M84 57L98 29H145L163 57" fill="#263750"/>
    <rect x="33" y="49" width="174" height="78" rx="11" fill="#162135"/><rect x="33" y="49" width="174" height="18" rx="6" fill="#394965"/><rect x="36" y="58" width="44" height="70" rx="10" fill="#25334b"/>
    <rect x="108" y="35" width="27" height="9" rx="2" fill="#e6edff"/><circle cx="129" cy="90" r="50" fill="#111d30"/><circle cx="129" cy="90" r="44" fill="#53617c"/><circle cx="129" cy="90" r="39" fill="#101b34"/><circle cx="129" cy="90" r="32" fill="url(#lens)"/><circle cx="117" cy="79" r="8" fill="#9edbff"/><circle cx="188" cy="76" r="4" fill="#ff7052"/></g>`
  }else drawing='<path d="M50 55L120 23L190 55V120L120 151L50 120Z" fill="#7898ee"/><path d="M50 55L120 87L190 55M120 87V151M85 39L155 71V100" stroke="white" stroke-width="6" fill="none"/>'
  return `<div class="art" style="--bg:${bg}"><svg aria-hidden="true" viewBox="0 0 240 170"><defs><radialGradient id="lens"><stop stop-color="#030b27"/><stop offset=".6" stop-color="#183a78"/><stop offset=".84" stop-color="#678ee4"/><stop offset="1" stop-color="#1d2845"/></radialGradient><pattern id="mesh" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#92a1b8"/><circle cx="2" cy="2" r="1.7" fill="#2b3751"/></pattern></defs><ellipse cx="120" cy="146" rx="84" ry="7" fill="#192b54" opacity=".09"/>${drawing}</svg>`.replaceAll('lens','lens'+key).replaceAll('mesh','mesh'+key)
}
