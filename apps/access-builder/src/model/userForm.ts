import type { UserProfile, UserProfilePatch, UserCreatePayload, RoleOption } from "./types";

export type UserFormState = {
    username: string;
    nome: string;
    cognome: string;
    ruolo: number;
    multiRuolo: number[];
    isMEPA: boolean;
    disabilitato: boolean;
    agente: string;
    buyer: string;
    ulterioriAgente: string;
    magazzino: string;
    cellulare: string;
    interno: string;
    fissoSede: string;
    sede: string;
    divisione: string;
    bu: string;
    funzione: string;
    divGeo: string;
    biografia: string;
    avatar: string;
    cover: string;
};

export type CreateUserFormState = UserFormState & { password: string };

export const emptyUserForm: UserFormState = {
    username: "",
    nome: "",
    cognome: "",
    ruolo: -1,
    multiRuolo: [],
    isMEPA: false,
    disabilitato: false,
    agente: "",
    buyer: "",
    ulterioriAgente: "",
    magazzino: "",
    cellulare: "",
    interno: "",
    fissoSede: "",
    sede: "",
    divisione: "",
    bu: "",
    funzione: "",
    divGeo: "",
    biografia: "",
    avatar: "",
    cover: "",
};

export function formFromProfile(profile: UserProfile | null, defaultRole: number): UserFormState {
    if (!profile) return { ...emptyUserForm, ruolo: defaultRole, multiRuolo: defaultRole >= 0 ? [defaultRole] : [] };

    return {
        username: profile.username ?? "",
        nome: profile.nome ?? "",
        cognome: profile.cognome ?? "",
        ruolo: Number(profile.ruolo ?? defaultRole),
        multiRuolo: Array.isArray(profile.multiRuolo) ? profile.multiRuolo.map(Number).filter(Number.isFinite) : [],
        isMEPA: Boolean(profile.isMEPA),
        disabilitato: Boolean(profile.disabilitato),
        agente: normalizeScalar(profile.codici?.agente),
        buyer: normalizeScalar(profile.codici?.buyer),
        ulterioriAgente: Array.isArray(profile.codici?.ulterioriAgente) ? profile.codici.ulterioriAgente.join(", ") : "",
        magazzino: profile.magazzino ?? "",
        cellulare: profile.details?.recapiti?.cellulare ?? "",
        interno: profile.details?.recapiti?.interno ?? "",
        fissoSede: profile.details?.recapiti?.fissoSede ?? "",
        sede: profile.details?.sede ?? "",
        divisione: profile.details?.divisione ?? "",
        bu: profile.details?.bu ?? "",
        funzione: profile.details?.funzione ?? "",
        divGeo: profile.details?.divGeo ?? "",
        biografia: profile.details?.biografia ?? "",
        avatar: profile.details?.immagini?.avatar ?? "",
        cover: profile.details?.immagini?.cover ?? "",
    };
}

function normalizeScalar(value: string | string[] | null | undefined): string {
    if (Array.isArray(value)) return value.join(", ");
    return value ?? "";
}

function splitList(value: string): string[] {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export function patchFromForm(form: UserFormState): UserProfilePatch {
    return {
        username: form.username.trim().toLowerCase(),
        nome: form.nome.trim(),
        cognome: form.cognome.trim(),
        ruolo: Number(form.ruolo),
        multiRuolo: form.multiRuolo.map(Number).filter(Number.isFinite),
        isMEPA: form.isMEPA,
        disabilitato: form.disabilitato,
        codici: {
            agente: form.agente.trim() || null,
            buyer: form.buyer.trim() || null,
            ulterioriAgente: splitList(form.ulterioriAgente),
        },
        magazzino: form.magazzino.trim() || null,
        details: {
            recapiti: {
                cellulare: form.cellulare.trim() || null,
                interno: form.interno.trim() || null,
                fissoSede: form.fissoSede.trim() || null,
            },
            sede: form.sede.trim() || null,
            divisione: form.divisione.trim() || null,
            bu: form.bu.trim() || null,
            funzione: form.funzione.trim() || null,
            divGeo: form.divGeo.trim() || null,
            biografia: form.biografia.trim() || null,
            immagini: {
                avatar: form.avatar.trim() || null,
                cover: form.cover.trim() || null,
            },
        },
    };
}

export function newUserForm(defaultRole: number, roles: RoleOption[]): CreateUserFormState {
    const role = roles.some(item => item.id === defaultRole) ? defaultRole : -1;
    return { ...emptyUserForm, ruolo: role, multiRuolo: role === -1 ? [] : [role], password: "" };
}

export function canCreateAccount(form: CreateUserFormState, roles: RoleOption[]): boolean {
    return Boolean(form.nome.trim() && form.cognome.trim() && form.username.trim() && form.password.trim().length >= 8 && roles.some(role => role.id === form.ruolo));
}

export function createPayloadFromForm(form: CreateUserFormState): UserCreatePayload {
    return { ...patchFromForm(form), username: form.username.trim().toLowerCase(), nome: form.nome.trim(), cognome: form.cognome.trim(), password: form.password, ruolo: Number(form.ruolo), multiRuolo: form.multiRuolo.map(Number).filter(Number.isFinite) };
}
