import { createContext, useContext } from 'react';

export interface LmsStatus {
  /** An LMS records progress, so notes about progress staying in this browser do not apply. */
  reportsToLms: boolean;
  /** The LMS opened the course for review: nothing is reported. */
  review: boolean;
}

export const LmsStatusContext = createContext<LmsStatus>({ reportsToLms: false, review: false });

export const useLmsStatus = () => useContext(LmsStatusContext);
