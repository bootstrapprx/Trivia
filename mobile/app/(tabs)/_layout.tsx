import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HapticTab } from "@/components/haptic-tab";
import { Platform } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { StudyProvider } from "@/lib/study-store";

export default function TabLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 8);
  const tabBarHeight = 56 + bottomPadding;

  return (
    <StudyProvider>
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tint,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          paddingTop: 8,
          paddingBottom: bottomPadding,
          height: tabBarHeight,
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 0.5,
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700", marginTop: 1 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Início",
          tabBarIcon: ({ focused }) => <Ionicons size={21} name={focused ? "home" : "home-outline"} color={focused ? "#176B5B" : "#83928B"} />,
        }}
      />
      <Tabs.Screen name="agenda" options={{ title: "Agenda", tabBarIcon: ({ focused }) => <Ionicons size={21} name={focused ? "calendar" : "calendar-outline"} color={focused ? "#176B5B" : "#83928B"} /> }} />
      <Tabs.Screen name="praticar" options={{ title: "Praticar", tabBarIcon: ({ focused }) => <Ionicons size={21} name={focused ? "flash" : "flash-outline"} color={focused ? "#176B5B" : "#83928B"} /> }} />
      <Tabs.Screen name="evolucao" options={{ title: "Evolução", tabBarIcon: ({ focused }) => <Ionicons size={21} name={focused ? "stats-chart" : "stats-chart-outline"} color={focused ? "#176B5B" : "#83928B"} /> }} />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: ({ focused }) => <Ionicons size={21} name={focused ? "person" : "person-outline"} color={focused ? "#176B5B" : "#83928B"} /> }} />
    </Tabs>
    </StudyProvider>
  );
}
