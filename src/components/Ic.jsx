// Iconos vectoriales (Lucide, licencia ISC). Sin emojis en toda la app.
import {
  Car, Plane, Bus, Ship, Sailboat, House, MapPin, TreePine, Gift, Snowflake, Sparkles, Star, FerrisWheel, Church,
  Landmark, Castle, Bell, BookOpen, Palette, Flame, Gem, Utensils, Coffee, IceCreamCone, Pizza, Sandwich, CakeSlice,
  Wine, ShoppingBag, Store, Tag, SquareParking, Sun, CloudSun, Cloud, CloudFog, CloudDrizzle, CloudRain, CloudSnow,
  CloudLightning, Wind, Droplets, Umbrella, Thermometer, Sunrise, Shirt, Footprints, Luggage, Backpack, IdCard,
  Smartphone, BatteryCharging, Plug, Glasses, Camera, Heart, Hand, Siren, Stethoscope, Pill, MessageCircle, Languages,
  Map as MapIc, Ticket, Settings, Bed, Navigation, Drama, Grape, Armchair, Clock, CalendarDays, Info, Lightbulb, Compass,
  Route, Spool, ShowerHead, Euro, Users, Lock, Download, Upload, LogOut, PartyPopper, Anchor, ShoppingCart, KeyRound,
  Waves, Check, Plus, Delete, ArrowRight, ArrowUp, ArrowDown, Volume2, Mic, Copy, Trash2, Pencil, Link, RefreshCw, Layers,
  LocateFixed, X, ChevronLeft, ChevronRight, LayoutGrid, Calendar, Search, Mountain, Scissors, Bath, Shield, Package, Flag, Moon,
  CircleCheck, Circle, Wifi, WifiOff, Hotel, Music, Brush, Shell, Fish, Croissant, Beer, Gamepad2, Gauge, Eye,
  Images, ImagePlus, Film, Play, Share2, LockOpen, ShieldCheck, HardDrive,
} from 'lucide'

const REG = {
  car: Car, plane: Plane, bus: Bus, ship: Ship, sailboat: Sailboat, house: House, 'map-pin': MapPin, tree: TreePine,
  gift: Gift, snowflake: Snowflake, sparkles: Sparkles, star: Star, 'ferris-wheel': FerrisWheel, church: Church,
  landmark: Landmark, castle: Castle, bell: Bell, book: BookOpen, palette: Palette, flame: Flame, gem: Gem,
  utensils: Utensils, coffee: Coffee, 'ice-cream': IceCreamCone, pizza: Pizza, sandwich: Sandwich, cake: CakeSlice,
  wine: Wine, 'shopping-bag': ShoppingBag, store: Store, tag: Tag, parking: SquareParking, sun: Sun, 'cloud-sun': CloudSun,
  cloud: Cloud, 'cloud-fog': CloudFog, 'cloud-drizzle': CloudDrizzle, 'cloud-rain': CloudRain, 'cloud-snow': CloudSnow,
  'cloud-lightning': CloudLightning, wind: Wind, droplets: Droplets, umbrella: Umbrella, thermometer: Thermometer,
  sunrise: Sunrise, shirt: Shirt, footprints: Footprints, luggage: Luggage, backpack: Backpack, 'id-card': IdCard,
  phone: Smartphone, battery: BatteryCharging, plug: Plug, glasses: Glasses, camera: Camera, heart: Heart, hand: Hand,
  siren: Siren, doctor: Stethoscope, pill: Pill, chat: MessageCircle, languages: Languages, map: MapIc, ticket: Ticket,
  settings: Settings, bed: Bed, navigation: Navigation, drama: Drama, grape: Grape, armchair: Armchair, clock: Clock,
  calendar: CalendarDays, info: Info, lightbulb: Lightbulb, compass: Compass, route: Route, spool: Spool,
  shower: ShowerHead, euro: Euro, users: Users, lock: Lock, download: Download, upload: Upload, logout: LogOut,
  party: PartyPopper, anchor: Anchor, cart: ShoppingCart, key: KeyRound, waves: Waves, check: Check, plus: Plus,
  delete: Delete, 'arrow-right': ArrowRight, 'arrow-up': ArrowUp, 'arrow-down': ArrowDown, volume: Volume2, mic: Mic,
  copy: Copy, trash: Trash2, pencil: Pencil, link: Link, refresh: RefreshCw, layers: Layers, locate: LocateFixed, x: X,
  back: ChevronLeft, 'chevron-right': ChevronRight, grid: LayoutGrid, 'calendar-simple': Calendar, search: Search, mountain: Mountain, scissors: Scissors,
  bath: Bath, shield: Shield, package: Package, flag: Flag, moon: Moon, 'circle-check': CircleCheck, circle: Circle,
  wifi: Wifi, 'wifi-off': WifiOff, hotel: Hotel, music: Music, brush: Brush, shell: Shell, fish: Fish, croissant: Croissant,
  beer: Beer, game: Gamepad2, gauge: Gauge, eye: Eye,
  images: Images, 'image-plus': ImagePlus, film: Film, play: Play, share: Share2, unlock: LockOpen, 'shield-check': ShieldCheck, drive: HardDrive,
}

export const hasIcon = n => !!REG[n]
const node = n => REG[n] || MapPin

export function Ic({ name, size = 20, sw = 1.75, class: cls = '', style }) {
  const n = node(name)
  return (
    <svg class={'ic ' + cls} style={style} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width={sw} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {n.map(([tag, attrs], i) => { const T = tag; return <T key={i} {...attrs} /> })}
    </svg>
  )
}

// Versión texto (para los marcadores de Leaflet)
export function icSvg(name, size = 18, sw = 2.2) {
  const inner = node(name).map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('')
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`
}

export const ICON_CHOICES = ['map-pin', 'footprints', 'ship', 'utensils', 'wine', 'coffee', 'tree', 'church', 'landmark', 'shopping-bag', 'camera', 'house', 'cart', 'route', 'sparkles', 'drama', 'gift', 'heart']
