import React, { useState } from "react";
import { useRouter } from "expo-router";
import OnboardingLayout from "../../components/OnboardingScreenLayout";
import { useOnboarding } from "@/context/onboarding-context";
import { View } from "react-native";
import AppText from "@/components/AppText";
import NextBtn from "@/components/buttons/NextBtn";
import BirthDatePicker from "@/components/BirthDatePicker";
import { COLORS } from "@/constants/colors";

const months = [
  "ene.",
  "feb.",
  "mar.",
  "abr.",
  "may.",
  "jun.",
  "jul.",
  "ago.",
  "sep.",
  "oct.",
  "nov.",
  "dic.",
];

function isValidDate(day: string, month: string, year: string) {
  const dayNum = parseInt(day, 10);
  const monthNum = months.indexOf(month);
  const yearNum = parseInt(year, 10);

  if (isNaN(dayNum) || isNaN(monthNum) || isNaN(yearNum)) return false;

  const date = new Date(yearNum, monthNum, dayNum);
  return (
    date.getFullYear() === yearNum &&
    date.getMonth() === monthNum &&
    date.getDate() === dayNum
  );
}

function getAge(day: string, month: string, year: string) {
  const birthDate = new Date(
    parseInt(year, 10),
    months.indexOf(month),
    parseInt(day, 10)
  );
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

export default function OnboardingStep3() {
  const router = useRouter();
  const { setData } = useOnboarding();

  const [day, setDay] = useState("06");
  const [month, setMonth] = useState("nov.");
  const [year, setYear] = useState("2008");

  const isDateValid = isValidDate(day, month, year);
  const age = getAge(day, month, year);
  const isValid = isDateValid && age >= 16;

  const handleNext = () => {
    if (isValid) {
      const monthNum = months.indexOf(month) + 1;
      const paddedMonth = monthNum.toString().padStart(2, "0");
      const paddedDay = day.padStart(2, "0");
      const birthdate = `${year}-${paddedMonth}-${paddedDay}`;

      setData({ birthdate });
      router.push("/(onboarding)/step5");
    }
  };

  return (
    <OnboardingLayout step={5}>
      <AppText
        weight="bold"
        style={{
          fontSize: 36,
          color: "#fff",
          lineHeight: 45,
        }}
      >
        ¿Cuál es tu fecha de nacimiento?
      </AppText>
      <BirthDatePicker
        day={day}
        setDay={setDay}
        month={month}
        setMonth={setMonth}
        year={year}
        setYear={setYear}
      />
      <View style={{ alignItems: "center" }}>
        <NextBtn onPress={handleNext} disabled={!isValid}>
          Siguiente
        </NextBtn>
        {!isDateValid && (
          <AppText style={{ color: COLORS.error, marginTop: 10, fontSize: 14 }}>
            Fecha inexistente
          </AppText>
        )}
        {isDateValid && age < 16 && (
          <AppText style={{ color: COLORS.error, marginTop: 10, fontSize: 14 }}>
            Debes tener al menos 16 años para continuar.
          </AppText>
        )}
      </View>
    </OnboardingLayout>
  );
}
