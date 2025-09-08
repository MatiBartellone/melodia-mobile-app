import { StyleSheet, Dimensions } from "react-native";

const { width } = Dimensions.get("window");

export const commonAuthStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    width: "80%",
    alignSelf: "center",
    paddingVertical: 80,
    justifyContent: "center",
  },
  centerContent: {
    width: "100%",
    flex: 1,
    gap: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonContainer: {
    width: "100%",
    gap: 15,
  },
  footer: {
    width: "100%",
    alignItems: "center",
    marginTop: 35,
  },
  title: {
    color: "white",
    fontSize: width * 0.07,
    textAlign: "center",
    lineHeight: width * 0.08,
  },
});