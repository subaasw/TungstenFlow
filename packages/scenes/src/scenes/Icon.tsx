import type { IconName } from "@repo/storyboard/schema";
import {
  Activity, AlertTriangle, Archive, Award, BarChart, Bell, Book, Box, CheckCircle,
  Clock, Cloud, Code, Cpu, Database, Eye, FileText, Filter, Folder, GitBranch,
  Globe, Grid, HardDrive, Hash, Key, Layers, Link, Lock, Mail, MapPin, Monitor,
  Package, Play, RefreshCw, Search, Send, Server, Settings, Share2, Shield,
  Shuffle, Sliders, Smartphone, Target, Terminal, TrendingUp, User, Users, Wifi,
  XCircle, Zap,
} from "react-feather";

const ICONS: Record<IconName, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = {
  activity: Activity,
  "alert-triangle": AlertTriangle,
  archive: Archive,
  award: Award,
  "bar-chart": BarChart,
  bell: Bell,
  book: Book,
  box: Box,
  "check-circle": CheckCircle,
  clock: Clock,
  cloud: Cloud,
  code: Code,
  cpu: Cpu,
  database: Database,
  eye: Eye,
  "file-text": FileText,
  filter: Filter,
  folder: Folder,
  gitBranch: GitBranch,
  globe: Globe,
  grid: Grid,
  "hard-drive": HardDrive,
  hash: Hash,
  key: Key,
  layers: Layers,
  link: Link,
  lock: Lock,
  mail: Mail,
  "map-pin": MapPin,
  monitor: Monitor,
  package: Package,
  play: Play,
  "refresh-cw": RefreshCw,
  search: Search,
  send: Send,
  server: Server,
  settings: Settings,
  "share-2": Share2,
  shield: Shield,
  shuffle: Shuffle,
  sliders: Sliders,
  smartphone: Smartphone,
  target: Target,
  terminal: Terminal,
  "trending-up": TrendingUp,
  user: User,
  users: Users,
  wifi: Wifi,
  "x-circle": XCircle,
  zap: Zap,
};

export const Icon: React.FC<{
  name: string;
  size?: number;
  color?: string;
  x: number;
  y: number;
}> = ({ name, size = 34, color, x, y }) => {
  const Component = ICONS[name as IconName];
  if (!Component) return null;

  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2})`}>
      <Component size={size} color={color} strokeWidth={2.1} />
    </g>
  );
};

export function hasIcon(name: string | undefined): name is string {
  return name !== undefined && name in ICONS;
}
