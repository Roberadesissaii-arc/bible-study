import { createContext, useContext } from "react";
export interface Ui { openSearch: (q?: string) => void; openPicker: () => void; openAsk: () => void; openSettings: () => void; openHelp: () => void }
export const UiContext = createContext<Ui>({ openSearch() {}, openPicker() {}, openAsk() {}, openSettings() {}, openHelp() {} });
export const useUi = () => useContext(UiContext);
