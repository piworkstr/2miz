// iPad'de yazılar ve simgeler telefondakinden büyük çizilir. Tek tek ekranlara dokunmak yerine JSX burada
// yakalanır: dosyanın başında "@jsxImportSource .../lib/jsx" yazan ekranlarda <Text>, <TextInput> ve Ionicons
// öğelerinin boyutu çarpılır. Telefonda çarpan 1'dir ve öğeler hiç değiştirilmeden React'e geçer.
// Çiftlik, hayal sahneleri, oyunlar ve kamera bu dosyayı kullanmaz; onlar kendi ölçüleriyle çizilir.
const PAD_SCALE = 1.25;

let factor; // ilk kullanımda hesaplanır (react-native yüklenmeden önce sorulmasın)
let RN = null;
let Icons = null;

function scaleOf() {
  if (factor === undefined) {
    try {
      RN = require('react-native');
      factor = RN.Platform.OS === 'ios' && RN.Platform.isPad === true ? PAD_SCALE : 1;
      if (factor !== 1) {
        try {
          Icons = require('@expo/vector-icons/Ionicons').default;
        } catch (_e) {
          Icons = null;
        }
      }
    } catch (_e) {
      factor = 1;
    }
  }
  return factor;
}

const round = (n) => Math.round(n * 10) / 10;

function scaleStyle(style, f) {
  const flat = RN.StyleSheet.flatten(style);
  if (!flat) return style;
  const hasSize = typeof flat.fontSize === 'number';
  const hasLine = typeof flat.lineHeight === 'number';
  if (!hasSize && !hasLine) return style;
  const out = { ...flat };
  if (hasSize) out.fontSize = round(flat.fontSize * f);
  if (hasLine) out.lineHeight = round(flat.lineHeight * f);
  return out;
}

// props değiştirilmez; gerekiyorsa kopyası döner.
function adjust(type, props) {
  const f = scaleOf();
  if (f === 1 || !props) return props;
  try {
    if (type === RN.Text || type === RN.TextInput) {
      if (props.style == null) return type === RN.Text ? { ...props, style: { fontSize: round(14 * f) } } : props;
      const style = scaleStyle(props.style, f);
      return style === props.style ? props : { ...props, style };
    }
    if (Icons && type === Icons && typeof props.size === 'number') return { ...props, size: Math.round(props.size * f) };
  } catch (_e) {
    // ölçekleme başarısız olursa öğe olduğu gibi çizilir
  }
  return props;
}

module.exports = { adjust, scaleOf, PAD_SCALE };
