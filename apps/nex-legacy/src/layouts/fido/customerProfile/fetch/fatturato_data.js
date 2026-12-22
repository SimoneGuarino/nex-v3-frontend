import { fidoJson } from "layouts/fido/shared/fidoTransport";

export function FatturatoData(userContext, abortController, setData, customerData, cselected) {
    if(userContext.details === undefined){return;}
    fidoJson(userContext, import.meta.env.VITE_API_CUSTOMERSFIDO + 'gt-cpdyrs', 'POST', {

        ctm: cselected,
        actm: customerData?.Anagrafica?.CodiceClienteIOT != undefined ? 
            customerData.Anagrafica.CodiceClienteIOT : '',
    }, abortController).then(res => {
        setData((prev) => {return prev?.Anagrafica?.CodiceCliente === customerData?.Anagrafica?.CodiceCliente ? {...prev, Fatturato: res} : prev});
    }).catch(error => console.log(error))
}