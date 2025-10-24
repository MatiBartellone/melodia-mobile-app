import { ImageSourcePropType } from "react-native";
import Svg, { ClipPath, Defs, G, Path, Image as SvgImage } from "react-native-svg";

interface IconWithImageProps {
  size?: number;
  image: ImageSourcePropType;
}

export function BookmarkIconWithImage({
  size = 64,
  image,
}: IconWithImageProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <ClipPath id="bookmarkClip">
          <Path
            d="M19 12C17.9 12 17 12.9 17 14V52C17 52.8 17.5 53.5 18.2 53.8C18.9 54.1 19.7 53.9 20.2 53.4L32 42.9L43.8 53.4C44.3 53.9 45.1 54.1 45.8 53.8C46.5 53.5 47 52.8 47 52V14C47 12.9 46.1 12 45 12H19Z"
          />
        </ClipPath>
      </Defs>

      <G clipPath="url(#bookmarkClip)">
        <SvgImage
          href={image}
          width="64"
          height="64"
          preserveAspectRatio="xMidYMid slice"
        />
      </G>
    </Svg>
  );
}


export function PlaylistPlayIconWithImage({
  size = 64,
  image,
}: IconWithImageProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      <Defs>
        <ClipPath id="clip">
          <Path
            d="M30,0C13.458,0,0,13.458,0,30s13.458,30,30,30s30-13.458,30-30S46.542,0,30,0z 
            M45.563,30.826l-22,15C23.394,45.941,23.197,46,23,46
            c-0.16,0-0.321-0.038-0.467-0.116C22.205,45.711,22,45.371,22,45V15
            c0-0.371,0.205-0.711,0.533-0.884c0.328-0.174,0.724-0.15,1.031,0.058l22,15
            C45.836,29.36,46,29.669,46,30S45.836,30.64,45.563,30.826z"
          />
        </ClipPath>
      </Defs>

      <G clipPath="url(#clip)">
        <SvgImage
          href={image}
          width="60"
          height="60"
          preserveAspectRatio="xMidYMid slice"
        />
      </G>
    </Svg>
  );
}

export function PauseCircleIconWithImage({
  size = 64,
  image,
}: IconWithImageProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      <Defs>
        <ClipPath id="pauseCircleClip">
          <Path
            d="M30,0C13.458,0,0,13.458,0,30s13.458,30,30,30
              s30-13.458,30-30S46.542,0,30,0z 
              M27,46h-8V14h8V46z 
              M41,46h-8V14h8V46z"
          />
        </ClipPath>
      </Defs>

      <G clipPath="url(#pauseCircleClip)">
        <SvgImage
          href={image}
          width="60"
          height="60"
          preserveAspectRatio="xMidYMid slice"
        />
      </G>
    </Svg>
  );
}