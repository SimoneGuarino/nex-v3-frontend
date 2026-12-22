import { fetchBackordersPage, type BackordersLoader } from "./api";

export const getData: BackordersLoader = (body, offset, signal) =>
    fetchBackordersPage("list", body, offset, signal);
