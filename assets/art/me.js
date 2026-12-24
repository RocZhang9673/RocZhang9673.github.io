// Pictures for the About page. `face` is his own avatar, redrawn in pixels.
import { icons as extra } from './me-icons.js';
import posts from './posts.js';
export default { w: posts.w, h: posts.h, icons: {
  ...extra,
  design: posts.icons['我的设计学习之旅'],
  flight: posts.icons['go-for-wwdc18-1'],
  boxing: posts.icons['20180909'],
} };
