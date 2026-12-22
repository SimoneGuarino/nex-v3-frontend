import { fetchBackordersPage, type BackordersLoader } from "./api";

export const getData: BackordersLoader = (body, offset, signal) =>
    fetchBackordersPage("details", body, offset, signal);
