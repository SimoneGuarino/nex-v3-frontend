import { mutateExclusion } from "./mutateExclusion";

export function ExcludeItem(data, setData, userContext, abortController, itemId, buyerTarget, isCurrent) {
    return mutateExclusion("create", data[itemId], setData, userContext, abortController, buyerTarget, isCurrent);
}
