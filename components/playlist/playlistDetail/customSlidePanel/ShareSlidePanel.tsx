import AppText from "@/components/AppText";
import SlidePanel from "@/components/SlidePanel";
import { COLORS } from "@/constants/colors";
import usersService from "@/services/usersService";
import { useUser } from "@/context/user-context";
import { User } from "@/types/user";

interface ShareSlidePanelProps {
  visible: boolean;
  setSlidePanelVisible: (visible: boolean) => void;
  friends: User[];
}

export default function ShareSlidePanel({
visible,
setSlidePanelVisible,
friends = [],
}: ShareSlidePanelProps) {

  return (      
    <SlidePanel 
      visible={visible}
      onClose={() => setSlidePanelVisible(false)}
      direction="bottom"> 
      <AppText style={{color: COLORS.textPrimary, padding: 20}}>Compartir Playlist - en construcción</AppText>

    </SlidePanel>
);
}