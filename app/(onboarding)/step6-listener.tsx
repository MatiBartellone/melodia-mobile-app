import OnboardingStep6Base from "../../components/OnboardingStep6";

export default function OnboardingStep6Listener() {
  return (
    <OnboardingStep6Base
      role="listener"
      fullNameLabel="¿Cómo te llamas?"
      fullNameHelper="Descuida, este nombre no será compartido."
      usernameLabel="¿Cuál será tu usuario?"
      usernameHelper="Esto aparecerá en tu perfil de Melodía."
      usernameIsOptional={false}
    />
  );
}