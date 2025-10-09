import Svg, {Rect, Path } from "react-native-svg";

// SVGs de los iconos de Spotify
function HomeIcon({ color }: { color: string }) {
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

function SearchIcon({ color, size }: { color: string; size?: number }) {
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

function LibraryIcon({ color }: { color: string }) {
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
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M16.8333 1.67639C16.8333 0.499235 18.1472 -0.223518 19.1717 0.390153L27.2637 5.23595C27.4893 5.37113 27.6711 5.55784 27.798 5.77533C27.9284 5.99952 28 6.2565 28 6.52285V26.4923C28 27.3248 27.3115 28 26.4627 28H18.3706C17.5215 28 16.8333 27.3248 16.8333 26.4923V1.67639ZM19.6282 3.87543V25.2589H25.2051V7.21482L19.6282 3.87543Z"
        fill={color}
      />
    </Svg>
  );
}

function CreateIcon({ color }: { color: string }) {
  return (
    <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      {/* Línea vertical */}
      <Path
        d="M12 5v14"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Línea horizontal */}
      <Path
        d="M5 12h14"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const ICON_PLAYLIST_COLOR ="#B3B3B3"

function MusicalNoteIcon({ color = ICON_PLAYLIST_COLOR, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size * (166.5 / 112.3)}
      viewBox="0 0 112.3 166.5"
      fill="none"
    >
      <Path
        d="M88.7,40.6c-24.5-16.3-28-40.4-28-40.6V0h-6.9l0.6,124.2c-5.7-5.4-14-9-23.4-9c-17.1,0-31,11.5-31,25.8
        c0,14.3,13.9,25.2,31,25.2c17,0,30.8-10.2,31-26.2H61v1c0,0,0,0,0,0c0,0,0,0,0-0.1l-0.3-116.1c4,6.3,11.1,13.7,23.9,23.3
        c25.3,18.9,7,38.6,7,38.6C108.4,79.2,112.3,56.4,88.7,40.6z"
        fill={color}
      />
    </Svg>

  );
}

function ShareIcon({ color = ICON_PLAYLIST_COLOR, size = 24 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Rect transparente (de fondo, opcional) */}
      <Rect width="24" height="24" fill="white" opacity="0" />

      {/* Marco del link */}
      <Path
        d="M20,11a1,1,0,0,0-1,1v6a1,1,0,0,1-1,1H6a1,1,0,0,1-1-1V6A1,1,0,0,1,6,5h6a1,1,0,0,0,0-2H6A3,3,0,0,0,3,6V18a3,3,0,0,0,3,3H18a3,3,0,0,0,3-3V12A1,1,0,0,0,20,11Z"
        fill={color}
      />
      {/* Flecha de compartir */}
      <Path
        d="M16,5h1.58l-6.29,6.28a1,1,0,0,0,0,1.42,1,1,0,0,0,1.42,0L19,6.42V8a1,1,0,0,0,1,1h0a1,1,0,0,0,1-1V4a1,1,0,0,0-1-1L16,3h0a1,1,0,0,0,0,2Z"
        fill={color}
      />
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
      {/* Cuerpo del candado */}
      <Path d="M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z" />
      {/* Arco del candado */}
      <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
      {/* Agujero central */}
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
        strokeWidth={bold ? 6 : 0}   // grosor extra del borde
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export { HomeIcon, SearchIcon, LibraryIcon, CreateIcon, MusicalNoteIcon, ShareIcon, LockIcon, GlobalIcon, DeleteIcon, EditIcon };
