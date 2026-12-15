import { DefaultTheme, ThemeProvider } from 'expo-router';
import { useContext, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { iosGroupedBackground } from '@/components/ui/color';
import { createDataSource, DataProvider, type FixtureScenario } from '@/data';
import { DataSourceContext } from '@/data/context';
import { colors } from '@/theme';

import { initialScenario, rememberScenario, ScenarioProvider, scenarioSwitchEnabled, type ScenarioSwitch } from './scenario';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.brand.olive,
    background: Platform.OS === 'web' ? colors.bg.canvas : iosGroupedBackground,
    card: Platform.OS === 'web' ? colors.surface.card : iosGroupedBackground,
    text: colors.text.primary,
    border: colors.border.subtle,
  },
};

export function AppProviders({ children }: { children: ReactNode }) {
  const outer = useContext(DataSourceContext);
  const themed = <ThemeProvider value={theme}>{children}</ThemeProvider>;
  if (outer) return themed;
  return scenarioSwitchEnabled() ? <FixtureDataProvider>{themed}</FixtureDataProvider> : <DataProvider>{themed}</DataProvider>;
}

function FixtureDataProvider({ children }: { children: ReactNode }) {
  const [scenario, setScenario] = useState<FixtureScenario>(initialScenario);
  const source = useMemo(() => createDataSource(scenario), [scenario]);
  const value = useMemo<ScenarioSwitch>(
    () => ({
      scenario,
      choose: (next) => {
        rememberScenario(next);
        setScenario(next);
      },
    }),
    [scenario],
  );
  return (
    <ScenarioProvider value={value}>
      <DataProvider key={scenario} source={source}>
        {children}
      </DataProvider>
    </ScenarioProvider>
  );
}
