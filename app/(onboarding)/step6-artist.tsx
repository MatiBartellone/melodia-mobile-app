import OnboardingStep6Base from "../../components/OnboardingStep6";

export default function OnboardingStep6Listener() {
  return (
    <OnboardingStep6Base
      role="artist"
      fullNameLabel="¿Cómo te llamas?"
      fullNameHelper="Descuida, este nombre no será compartido."
      usernameLabel="¿Cuál será tu nombre artístico?"
      usernameHelper="Con este nombre te conocerán en Melodía. Puedes omitirlo y completarlo más adelante."
      usernameIsOptional={true}
    />
  );
}