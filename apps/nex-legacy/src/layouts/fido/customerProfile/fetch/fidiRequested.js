import { fidoJson } from "layouts/fido/shared/fidoTransport";

export function FidiRequestedAPI(userContext, abortController,setFidiRequested) {
    if(userContext.details === undefined){return;}
    fidoJson(userContext, import.meta.env.VITE_API_CUSTOMERSFIDO + 'rqs-fdi', 'POST', {

    }, abortController).then(res => {
        setFidiRequested(res.data);
    }).catch(error => console.log(error))
}