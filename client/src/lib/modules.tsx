import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, type TenantModule } from './api.ts';

type ModulesState = { modules: TenantModule[]; loading: boolean };

const ModulesContext = createContext<ModulesState>({ modules: [], loading: true });

// Fetched once here (TenantLayout is the common ancestor of the nav and
// every /tenant/* page) so the nav's "is CRM enabled" check and the route
// guard's check never diverge from two separate fetches racing each other.
export function ModulesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ModulesState>({ modules: [], loading: true });

  useEffect(() => {
    api.tenantModules().then((result) => setState({ modules: result.modules, loading: false }));
  }, []);

  return <ModulesContext.Provider value={state}>{children}</ModulesContext.Provider>;
}

export function useModules() {
  return useContext(ModulesContext);
}

export function useModuleEnabled(key: string): boolean | null {
  const { modules, loading } = useModules();
  if (loading) return null; // not known yet — caller should avoid redirecting on this
  return modules.find((m) => m.key === key)?.enabled ?? false;
}
