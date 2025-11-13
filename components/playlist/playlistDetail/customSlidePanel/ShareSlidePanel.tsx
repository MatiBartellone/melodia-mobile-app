import React, { useEffect, useState } from "react";
import AppText from "@/components/AppText";
import SlidePanel from "@/components/SlidePanel";
import { COLORS } from "@/constants/colors";
import usersService from "@/services/usersService";
import { useUser } from "@/context/user-context";
import { PublicUser } from "@/types/user";

interface ShareSlidePanelProps {
  visible: boolean;
  setSlidePanelVisible: (visible: boolean) => void;
}

export default function ShareSlidePanel({
  visible,
  setSlidePanelVisible,
}: ShareSlidePanelProps) {
  const { user } = useUser();
  const [friends, setFriends] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!visible) return;
      if (!user?.id) {
        setFriends([]);
        return;
      }
      setLoading(true);
      try {
        const data = await usersService.getFriends(user.id);
        if (mounted) setFriends(Array.isArray(data) ? data : []);
      } catch (e) {
        if (mounted) setFriends([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [visible, user?.id]);

  return (
    <SlidePanel visible={visible} onClose={() => setSlidePanelVisible(false)} direction="bottom">
      <AppText weight="bold" style={{ color: COLORS.textPrimary, padding: 16 }}>
        Compartir con amigos
      </AppText>

      {loading ? (
        <AppText style={{ color: COLORS.textPrimary, paddingHorizontal: 16 }}>Cargando amigos...</AppText>
      ) : !user ? (
        <AppText style={{ color: COLORS.textPrimary, paddingHorizontal: 16 }}>Inicia sesión para ver tus amigos</AppText>
      ) : friends.length === 0 ? (
        <AppText style={{ color: COLORS.textPrimary, paddingHorizontal: 16 }}>No tienes amigos para compartir</AppText>
      ) : (
        <React.Fragment>
          {friends.map((f) => (
            <AppText key={f.id} style={{ color: COLORS.textPrimary, paddingHorizontal: 16, paddingVertical: 6 }}>
              {f.username}
            </AppText>
          ))}
        </React.Fragment>
      )}
    </SlidePanel>
  );
}