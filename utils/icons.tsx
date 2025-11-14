import Svg, {Rect, Path, Polyline, Line, Defs, ClipPath,Image as SvgImage,G, Circle} from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";
import { Text, View } from "react-native";

// SVGs de los iconos de Spotify
function HomeIcon({ color, active }: { color: string; active?: boolean }) {
  if (active) {
    // Versión con fill (activa)
    return (
      <Svg width="22" height="24" viewBox="0 0 28 30" fill="none">
        <Path
          d="M13.8266 1.03101L1.04828 8.75244C1.01831 8.77055 1 8.80301 1 8.83802V28.9001C1 28.9553 1.04477 29.0001 1.1 29.0001H10.2627C10.3179 29.0001 10.3627 28.9553 10.3627 28.9001V18.8126C10.3627 18.7574 10.4074 18.7126 10.4627 18.7126H17.5479C17.6031 18.7126 17.6479 18.7574 17.6479 18.8126V28.9001C17.6479 28.9553 17.6927 29.0001 17.7479 29.0001H26.9C26.9552 29.0001 27 28.9553 27 28.9001V8.83857C27 8.80326 26.9814 8.77056 26.951 8.75255L13.9293 1.03058C13.8976 1.01178 13.8581 1.01195 13.8266 1.03101Z"
          fill={color}
          stroke={color}
          strokeWidth={2}
        />
      </Svg>
    );
  }
  
  // Versión outline (inactiva)
  return (
    <Svg width="22" height="24" viewBox="0 0 28 30" fill="none">
      <Path
        d="M13.8266 1.03101L1.04828 8.75244C1.01831 8.77055 1 8.80301 1 8.83802V28.9001C1 28.9553 1.04477 29.0001 1.1 29.0001H10.2627C10.3179 29.0001 10.3627 28.9553 10.3627 28.9001V18.8126C10.3627 18.7574 10.4074 18.7126 10.4627 18.7126H17.5479C17.6031 18.7126 17.6479 18.7574 17.6479 18.8126V28.9001C17.6479 28.9553 17.6927 29.0001 17.7479 29.0001H26.9C26.9552 29.0001 27 28.9553 27 28.9001V8.83857C27 8.80326 26.9814 8.77056 26.951 8.75255L13.9293 1.03058C13.8976 1.01178 13.8581 1.01195 13.8266 1.03101Z"
        fill="none"
        stroke={color}
        strokeWidth={2}
      />
    </Svg>
  );
}

function SearchIcon({ color, size, active }: { color: string; size?: number; active?: boolean }) {
  if (active) {
    // Versión con círculo dentro (activa)
    return (
      <Svg width={size || 24} height={size || 24} viewBox="0 0 30 30" fill="none">
        <Path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M22.5266 20.6346C24.1078 18.5736 25.0494 15.9851 25.0494 13.1733C25.0494 6.45034 19.6659 1 13.0247 1C6.3835 1 1 6.45034 1 13.1733C1 19.8963 6.3835 25.3466 13.0247 25.3466C15.9765 25.3466 18.6799 24.2705 20.7726 22.4835L26.8393 28.6246C27.3334 29.1251 28.135 29.1251 28.6292 28.6246C29.1236 28.1247 29.1236 27.3132 28.6292 26.8126L22.5266 20.6346ZM13.0247 22.9121C7.71199 22.9121 3.40482 18.5517 3.40482 13.1733C3.40482 7.79493 7.71199 3.43454 13.0247 3.43454C18.3375 3.43454 22.6446 7.79493 22.6446 13.1733C22.6446 18.5517 18.3375 22.9121 13.0247 22.9121Z"
          fill={color}
          stroke={color}
          strokeWidth={0.5}
        />
        <Circle
          cx="13.0247"
          cy="13.1733"
          r="6.5"
          fill={color}
        />
      </Svg>
    );
  }
  
  // Versión normal sin círculo (inactiva)
  return (
    <Svg width={size || 24} height={size || 24} viewBox="0 0 30 30" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M22.5266 20.6346C24.1078 18.5736 25.0494 15.9851 25.0494 13.1733C25.0494 6.45034 19.6659 1 13.0247 1C6.3835 1 1 6.45034 1 13.1733C1 19.8963 6.3835 25.3466 13.0247 25.3466C15.9765 25.3466 18.6799 24.2705 20.7726 22.4835L26.8393 28.6246C27.3334 29.1251 28.135 29.1251 28.6292 28.6246C29.1236 28.1247 29.1236 27.3132 28.6292 26.8126L22.5266 20.6346ZM13.0247 22.9121C7.71199 22.9121 3.40482 18.5517 3.40482 13.1733C3.40482 7.79493 7.71199 3.43454 13.0247 3.43454C18.3375 3.43454 22.6446 7.79493 22.6446 13.1733C22.6446 18.5517 18.3375 22.9121 13.0247 22.9121Z"
        fill={color}
        stroke={color}
        strokeWidth={0.5}
      />
    </Svg>
  );
}

function LibraryIcon({ color, active }: { color: string; active?: boolean }) {
  return (
    <Svg width="22" height="22" viewBox="0 0 28 28" fill="none">
      <Path
        d="M1.40121 0C0.627423 0 0 0.61501 0 1.37457V26.5786C0 27.3381 0.627423 27.9532 1.40121 27.9532C2.175 27.9532 2.80242 27.3381 2.80242 26.5786V1.37457C2.80242 0.61501 2.175 0 1.40121 0Z"
        fill={color}
      />
      <Path
        d="M8.44582 1.37457C8.44582 0.61501 9.07324 0 9.84703 0C10.6208 0 11.2482 0.61501 11.2482 1.37457V26.5786C11.2482 27.3381 10.6208 27.9532 9.84703 27.9532C9.07324 27.9532 8.44582 27.3381 8.44582 26.5786V1.37457Z"
        fill={color}
      />
      {active ? (
        <Path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M16.8333 1.67639C16.8333 0.499235 18.1472 -0.223518 19.1717 0.390153L27.2637 5.23595C27.4893 5.37113 27.6711 5.55784 27.798 5.77533C27.9284 5.99952 28 6.2565 28 6.52285V26.4923C28 27.3248 27.3115 28 26.4627 28H18.3706C17.5215 28 16.8333 27.3248 16.8333 26.4923V1.67639Z"
          fill={color}
        />
      ) : (
        <Path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M16.8333 1.67639C16.8333 0.499235 18.1472 -0.223518 19.1717 0.390153L27.2637 5.23595C27.4893 5.37113 27.6711 5.55784 27.798 5.77533C27.9284 5.99952 28 6.2565 28 6.52285V26.4923C28 27.3248 27.3115 28 26.4627 28H18.3706C17.5215 28 16.8333 27.3248 16.8333 26.4923V1.67639ZM19.6282 3.87543V25.2589H25.2051V7.21482L19.6282 3.87543Z"
          fill={color}
        />
      )}
    </Svg>
  );
}

function CreateIcon({ color }: { color: string }) {
  return (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      {/* Línea vertical */}
      <Path
        d="M12 5v14"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Línea horizontal */}
      <Path
        d="M5 12h14"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const ICON_PLAYLIST_COLOR ="#B3B3B3"

function MusicalNoteIcon({ color = ICON_PLAYLIST_COLOR, size = 20 }: { color?: string; size?: number }) {
  return (
    <Ionicons name="musical-notes" size={size} color={color} />
    // <Svg
    //   width={size}
    //   height={size * (166.5 / 112.3)}
    //   viewBox="0 0 112.3 166.5"
    //   fill="none"
    // >
    //   <Path
    //     d="M88.7,40.6c-24.5-16.3-28-40.4-28-40.6V0h-6.9l0.6,124.2c-5.7-5.4-14-9-23.4-9c-17.1,0-31,11.5-31,25.8
    //     c0,14.3,13.9,25.2,31,25.2c17,0,30.8-10.2,31-26.2H61v1c0,0,0,0,0,0c0,0,0,0,0-0.1l-0.3-116.1c4,6.3,11.1,13.7,23.9,23.3
    //     c25.3,18.9,7,38.6,7,38.6C108.4,79.2,112.3,56.4,88.7,40.6z"
    //     fill={color}
    //   />
    // </Svg>

  );
}

function ShareIcon({
  size = 24,
  color = "#FFFFFF", // blanco tipo Spotify
  strokeWidth = 1,
}: {
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Contorno del recuadro */}
      <Path d="M4 8a3 3 0 0 1 3-3h6M20 12v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8" />

      {/* Flecha de enlace externa */}
      <Path d="M14 3h7v7" />
      <Path d="M21 3L10 14" />
    </Svg>
  );
}
function LockIcon({ color = ICON_PLAYLIST_COLOR, size = 24 }: { color?: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z" />
      <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
      <Path d="M12 15v2" />
    </Svg>
  );
}

function GlobalIcon({ color = ICON_PLAYLIST_COLOR, size = 24 }: { color?: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Círculo exterior */}
      <Path d="M12 22C17.523 22 22 17.523 22 12S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
      {/* Eje horizontal */}
      <Path d="M2 12h20" />
      {/* Meridianos (curvas verticales) */}
      <Path d="M12 2c2.5 3 4 7 4 10s-1.5 7-4 10c-2.5-3-4-7-4-10s1.5-7 4-10z" />
    </Svg>
  );
}

function DeleteIcon({ color = ICON_PLAYLIST_COLOR, size = 24 }: { color?: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Círculo exterior */}
      <Path d="M12 22C17.523 22 22 17.523 22 12S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
      {/* Línea horizontal (signo menos) */}
      <Path d="M8 12h8" />
    </Svg>
  );
}

function EditIcon({
  color = ICON_PLAYLIST_COLOR,
  size = 24,
  bold = true,
}: {
  color?: string;
  size?: number;
  bold?: boolean;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 168 168"
      fill="none"
    >
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M104.416 24.8787C108.367 20.2087 115.466 19.9135 119.792 24.239L130.812 35.2597C134.657 39.105 134.914 45.2559 131.4 49.4079L58.8628 135.134C58.5579 135.495 58.183 135.789 57.7608 136L43.0828 143.339H139.854C141.779 143.339 143.34 144.9 143.34 146.825C143.34 148.75 141.779 150.31 139.854 150.31H28.318C26.7015 150.31 25.2971 149.199 24.9257 147.626C24.5543 146.052 25.3134 144.43 26.7592 143.707L54.0034 130.085L126.079 44.9048C127.25 43.5209 127.165 41.4705 125.883 40.1885L114.863 29.1684C113.421 27.7264 111.054 27.8249 109.737 29.3816L38.3834 113.709L31.6246 133.985C31.0159 135.811 29.042 136.798 27.2158 136.189C25.3896 135.581 24.4026 133.607 25.0114 131.781L31.9824 110.868C32.1226 110.447 32.3418 110.057 32.6282 109.718L104.416 24.8787Z"
        fill={color}
        stroke={bold ? color : "none"}
        strokeWidth={bold ? 6 : 0}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function UnknownSongIcon({
  color = "#999",
  size = 24,
  bold = false,
  fill = "#0009",
}: {
  color?: string;
  size?: number;
  bold?: boolean;
  fill?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="
          M19 12
          C19 15.866 15.866 19 12 19
          C8.13401 19 5 15.866 5 12
          C5 8.13401 8.13401 5 12 5
          C13.8565 5 15.637 5.7375 16.9497 7.05025
          C18.2625 8.36301 19 10.1435 19 12Z

          M13 12
          C13 12.5523 12.5523 13 12 13
          C11.4477 13 11 12.5523 11 12
          C11 11.4477 11.4477 11 12 11
          C12.5523 11 13 11.4477 13 12Z
        "
        fill={fill} 
        stroke={color} 
        strokeWidth={bold ? 2 : 0.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <Path
        d="M8 12C8 9.79086 9.79086 8 12 8"
        stroke={color}
        strokeWidth={bold ? 2 : 0.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function MenuIcon({
  color = ICON_PLAYLIST_COLOR,
  size = 24,
  bold = true,
}: {
  color?: string;
  size?: number;
  bold?: boolean;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <Path
        d="M19 13C19.5523 13 20 12.5523 20 12C20 11.4477 19.5523 11 19 11C18.4477 11 18 11.4477 18 12C18 12.5523 18.4477 13 19 13Z"
        stroke={color}
        strokeWidth={bold ? 2 : 1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12 13C12.5523 13 13 12.5523 13 12C13 11.4477 12.5523 11 12 11C11.4477 11 11 11.4477 11 12C11 12.5523 11.4477 13 12 13Z"
        stroke={color}
        strokeWidth={bold ? 2 : 1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M5 13C5.55228 13 6 12.5523 6 12C6 11.4477 5.55228 11 5 11C4.44772 11 4 11.4477 4 12C4 12.5523 4.44772 13 5 13Z"
        stroke={color}
        strokeWidth={bold ? 2 : 1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function FavoriteIcon({
  color = ICON_PLAYLIST_COLOR,
  size = 24,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
    >
      <Path
        d="M64 117.3a8.5 8.5 0 0 1-6-2.5L18.2 74.3C7.2 63.3 2 51.2 2 38.4 2 20 16.3 6.7 34.5 6.7c9.5 0 18.4 3.9 25 10.8 6.6-6.9 15.5-10.8 25-10.8 18.2 0 32.5 13.3 32.5 31.7 0 12.8-5.2 24.9-16.2 35.9l-39.8 40.5a8.5 8.5 0 0 1-6 2.5Z"
        fill={color}
      />
    </Svg>
  );
}

function TrashIcon({ color = ICON_PLAYLIST_COLOR, size = 24 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect width={30} height={30} fill="none" />
      <Polyline
        points="8 8 9 18 15 18 16 8"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Line
        x1={7}
        y1={8}
        x2={17}
        y2={8}
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Polyline
        points="10.5 8 10.5 6 13.5 6 13.5 8"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}


function BookmarkIcon({
  color = ICON_PLAYLIST_COLOR,
  size = 24,
  filled = false,
}: {
  color?: string;
  size?: number;
  filled?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Path
        d="M19 12C17.9 12 17 12.9 17 14V52C17 52.8 17.5 53.5 18.2 53.8C18.9 54.1 19.7 53.9 20.2 53.4L32 42.9L43.8 53.4C44.3 53.9 45.1 54.1 45.8 53.8C46.5 53.5 47 52.8 47 52V14C47 12.9 46.1 12 45 12H19Z"
        fill={filled ? color : "none"}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function HistoryIcon({
  color = ICON_PLAYLIST_COLOR,
  size = 24,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
      d="M12,6a1,1,0,0,0-1,1v5a1,1,0,0,0,.293.707l3,3a1,1,0,0,0,1.414-1.414L13,11.586V7A1,1,0,0,0,12,6Z
      M23.812,10.132A12,12,0,0,0,3.578,3.415V1a1,1,0,0,0-2,0V5a2,2,0,0,0,2,2h4a1,1,0,0,0,0-2H4.827a9.99,9.99,0,1,1-2.835,7.878A.982.982,0,0,0,1,12a1.007,1.007,0,0,0-1,1.1,12,12,0,1,0,23.808-2.969Z"
      fill={color}
      stroke={color}
      strokeWidth={0.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      />
    </Svg>
  );
}

function DeleteHistoryIcon({
  color = ICON_PLAYLIST_COLOR,
  size = 24,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M 18 6 L 17.1991 18.0129 C 17.129 19.065 17.0939 19.5911 16.8667 19.99 C 16.6666 20.3412 16.3648 20.6235 16.0011 20.7998 C 15.588 21 15.0607 21 14.0062 21 H 9.99377 C 8.93927 21 8.41202 21 7.99889 20.7998 C 7.63517 20.6235 7.33339 20.3412 7.13332 19.99 C 6.90607 19.5911 6.871 19.065 6.80086 18.0129 L 6 6 M 4 6 H 20 M 16 6 L 15.7294 5.18807 C 15.4671 4.40125 15.3359 4.00784 15.0927 3.71698 C 14.8779 3.46013 14.6021 3.26132 14.2905 3.13878 C 13.9376 3 13.523 3 12.6936 3 H 11.3064 C 10.477 3 10.0624 3 9.70951 3.13878 C 9.39792 3.26132 9.12208 3.46013 8.90729 3.71698 C 8.66405 4.00784 8.53292 4.40125 8.27064 5.18807 L 8 6"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ArtistIcon({
  color = ICON_PLAYLIST_COLOR,
  size = 24,
}: {
  color?: string;
  size?: number;
}){
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
  <Circle cx="12" cy="7" r="3" stroke={color} strokeWidth={2} />
  <Circle
    cx="18"
    cy="18"
    r="2"
    stroke={color}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
  <Path
    d="M12.341 20H6a2 2 0 0 1-2-2a4 4 0 0 1 4-4h5.528M20 18v-7l2 2"
    stroke={color}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
</Svg>
  )
}

function UncheckedIcon({
  color = ICON_PLAYLIST_COLOR,
  size = 24,
}: {
  color?: string;
  size?: number;
}) {return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16,2 L16,16 L2,16 L2,2 L16,2 L16,2 Z M16,0 L2,0 C0.9,0 0,0.9 0,2 L0,16 C0,17.1 0.9,18 2,18 L16,18 C17.1,18 18,17.1 18,16 L18,2 C18,0.9 17.1,0 16,0 L16,0 L16,0 Z"
        stroke={color}
        strokeWidth={1}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={color}
      />
    </Svg>
  );
}

function CheckedIcon({
  color = ICON_PLAYLIST_COLOR,
  size = 24,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4.9,7.1 L3.5,8.5 L8,13 L18,3 L16.6,1.6 L8,10.2 L4.9,7.1 L4.9,7.1 Z M16,16 L2,16 L2,2 L12,2 L12,0 L2,0 C0.9,0 0,0.9 0,2 L0,16 C0,17.1 0.9,18 2,18 L16,18 C17.1,18 18,17.1 18,16 L18,8 L16,8 L16,16 L16,16 Z"
        stroke={color}
        strokeWidth={1}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={color}
      />
      </Svg>
  );
}
function DragHandleIcon({
  color = ICON_PLAYLIST_COLOR,
  size = 24,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 12 24"
      fill="none"
    >
      <Circle cx="4" cy="7" r="1.5" fill={color} />
      <Circle cx="4" cy="12" r="1.5" fill={color} />
      <Circle cx="4" cy="17" r="1.5" fill={color} />
      <Circle cx="8" cy="7" r="1.5" fill={color} />
      <Circle cx="8" cy="12" r="1.5" fill={color} />
      <Circle cx="8" cy="17" r="1.5" fill={color} />
    </Svg>
  );
}

function BellIcon({ size = 24, color = ICON_PLAYLIST_COLOR, unreadCount = 0 }: { size?: number; color?: string; unreadCount?: number }) {
  const hasUnread = unreadCount > 0;
  const displayCount = unreadCount > 9 ? "9+" : String(unreadCount);
  
  return (
    <View style={{ position: 'relative' }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M18 8C18 6.4087 17.3679 4.88258 16.2426 3.75736C15.1174 2.63214 13.5913 2 12 2C10.4087 2 8.88258 2.63214 7.75736 3.75736C6.63214 4.88258 6 6.4087 6 8C6 15 3 17 3 17H21C21 17 18 15 18 8Z"
          stroke={ hasUnread ? "#fff" : color }
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={ hasUnread ? "#fff" : "none" }
        />
        <Path
          d="M13.73 21C13.5542 21.3031 13.3019 21.5547 12.9982 21.7295C12.6946 21.9044 12.3504 21.9965 12 21.9965C11.6496 21.9965 11.3054 21.9044 11.0018 21.7295C10.6982 21.5547 10.4458 21.3031 10.27 21"
          stroke={ hasUnread ? "#fff" : color }
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      {hasUnread && (
        <View
          style={{
            position: 'absolute',
            top: -6,
            right: -8,
            backgroundColor: COLORS.melodiaSecondary,
            borderRadius: 12,
            minWidth: 20,
            height: 20,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 0,
            borderWidth: 1.5,
            borderColor: COLORS.background,
          }}
        >
          <Text
            style={{
              color: '#fff',
              fontSize: 10,
              fontWeight: 'bold',
              textAlign: 'center',
              lineHeight: 10,
            }}
          >
            {displayCount}
          </Text>
        </View>
      )}
    </View>
  );
}

export { HomeIcon, SearchIcon, LibraryIcon, CreateIcon, MusicalNoteIcon, ShareIcon, LockIcon, GlobalIcon, DeleteIcon, EditIcon, MenuIcon, UnknownSongIcon, FavoriteIcon, TrashIcon, BookmarkIcon, HistoryIcon, DeleteHistoryIcon, ArtistIcon, UncheckedIcon, CheckedIcon, DragHandleIcon, BellIcon };