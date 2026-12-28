import { useEffect } from 'react';
import { getToken, onOtherTab, onSessionEnd } from '../utils/session';
import { useLogout } from './useLogout';

// Redux remembers the user after a reload, but the token decides. Without one (signed out in
// another tab, too old, account deleted), Redux forgets the user too.
export const useSession = () => {
  const logout = useLogout();
  useEffect(() => {
    if (!getToken()) logout();
    const stops = [
      onSessionEnd(logout),
      // Someone else signed in there: this page would mix two accounts, so it starts again
      onOtherTab((token) => (token ? window.location.reload() : logout())),
    ];
    return () => stops.forEach((stop) => stop());
  }, [logout]);
};
