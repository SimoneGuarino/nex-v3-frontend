import { mutateExclusion } from "./mutateExclusion";

export function ReintegrateItem(data, setData, userContext, abortController, itemId, buyerTarget, isCurrent) {
    return mutateExclusion("delete", data[itemId], setData, userContext, abortController, buyerTarget, isCurrent);
}
