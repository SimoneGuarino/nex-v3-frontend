import React, { useEffect, useState } from "react"
import { GetQueueListAPI, queueElement } from "../fetchData/queueList";
import { FDBox } from "@nex/fd-ui";
import { FaRegClock } from "react-icons/fa";
import { BsBoxes } from "react-icons/bs";
import { useMaterialUIController } from "context";
import { LuCalendarClock } from "react-icons/lu"
import { formatISODate } from "utils/date/getDate";
import { GeneralError } from "components/NoData/generalError";
import ErrorIMG from "assets/images/emptyBox-removebg.png";
import { SiOpentelemetry } from "react-icons/si";

const ClockIcon = FaRegClock as React.FC<{ size?: number, className?: string }>
const BoxesIcon = BsBoxes as React.FC<{ size?: number, className?: string }>
const CalendarClockIcon = LuCalendarClock as React.FC<{ size?: number, className?: string }>
const TelescopeIcon = SiOpentelemetry as React.FC<{ size?: number, className?: string }>

export function QueueListDialog() {
    const [, setQueueLoading] = useState(false)
    const [queueList, setQueueList] = useState<queueElement[]>([])
    const [avgTime, setAvgTime] = useState<number | null>(null)
    const [controller] = useMaterialUIController()
    const darkMode = controller.darkMode

    useEffect(() => {
        let cancelled = false;
        const ac = new AbortController();
        setQueueLoading(true)

        const setData = (res: any) => {
            const arr = Array.isArray(res.data) ? (res.data as queueElement[]) : [];
            if (!cancelled) {
                setQueueList(arr);
                setAvgTime(res.avgTime)
            }
        };


        const ChangeLoadStatus = ({ bool }: { from: string; bool: boolean }) => {
            if (!cancelled) {
                setQueueLoading(bool);
            }


        };

        GetQueueListAPI({
            abortController: ac,
            setData: setData,
            ChangeLoadStatus,
        })

        return () => {
            cancelled = true;
            ac.abort();
        };
    }, [])


    function formatDuration(totalSeconds: number | null, showUnit: boolean) {
        if (typeof totalSeconds !== "number") {
            return "N.D."
        }

        const hours = Math.floor(totalSeconds / 3600)
        const minutes = Math.floor((totalSeconds % 3600) / 60)
        const seconds = totalSeconds % 60

        if (hours > 0) {
            return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")} ${showUnit ? "Ore" : ""}`
        }

        return `${minutes}:${seconds.toString().padStart(2, "0")} ${showUnit ? "Minuti" : ""}`
    }

    function processTime(avgTimeMs: number | null, quantita: number) {
        if (typeof avgTimeMs !== "number") {
            return null;
        }
        return Math.max(0, Math.round((avgTimeMs * quantita) / 1000));
    }

    let cumulativeWaitSeconds = 0;

    return (
        <div className="flex flex-col gap-2">
            {queueList && Array.isArray(queueList) && queueList.length > 0 ? (
                queueList.map((e, index) => {
                    const rowProcessTimeSeconds = processTime(avgTime, e.quantita);
                    const rowEstimatedWaitSeconds = typeof avgTime === "number" ? cumulativeWaitSeconds : null;

                    if (typeof rowProcessTimeSeconds === "number") {
                        cumulativeWaitSeconds += rowProcessTimeSeconds;
                    }

                    return (
                        <FDBox
                            key={`${e.prefisso_brand}-${e.data_prenotazione}-${index}`}
                            pad="sm"
                            radius="lg"
                            className="flex flex-col gap-2 border-b"
                            color={darkMode ? "neutral" : "light"}
                        >
                            <div className="flex items-center gap-1">
                                <span className={`flex items-center justify-center aspect-square w-[1.5rem] h-[1.5rem] rounded-full text-sm text-neutral-600 font-semibold ${index === 0 ? "bg-green-400" : "bg-yellow-400"}`}>{`${index + 1}`}</span>
                                <span>{e.prefisso_brand}</span>

                                {index === 0 ? (
                                    <div className="flex gap-1 items-center ml-auto">
                                        <span className="text-sm">In Corso</span>
                                    </div>
                                ) : (
                                    <div className="flex gap-1 items-center ml-auto">
                                        <span className="text-sm">Avvio stimato tra:</span>
                                        <span className="text-sm font-semibold">
                                            {formatDuration(rowEstimatedWaitSeconds, true)}
                                        </span>
                                        <ClockIcon />
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center justify-center gap-2 text-xs text-neutral-500 dark:text-neutral-300">
                                <div
                                    className="flex items-center gap-1"
                                    data-tooltip-id="buyer-assistant-tooltip"
                                    data-tooltip-content="Profondità"
                                >
                                    <TelescopeIcon size={18} />
                                    <span>{e.orizzonte_temporale === 1 ? "30 Giorni" : e.orizzonte_temporale === 2 ? "60 Giorni" : "N.D."}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <BoxesIcon size={18} />
                                    <span>{e.quantita} prodotti</span>
                                </div>
                                <div
                                    className="flex items-center gap-1"
                                    data-tooltip-id="buyer-assistant-tooltip"
                                    data-tooltip-content="Tempo di elaborazione stimato"
                                >
                                    <ClockIcon size={18} />
                                    <span>{formatDuration(rowProcessTimeSeconds, true)}</span>
                                </div>
                                <div
                                    className="flex items-center gap-1"
                                    data-tooltip-id="buyer-assistant-tooltip"
                                    data-tooltip-content="Data prenotazione"
                                >
                                    <CalendarClockIcon size={18} />
                                    <span>{formatISODate(e.data_prenotazione)}</span>
                                </div>
                            </div>
                        </FDBox>
                    );
                })

            ) : (
                <GeneralError
                    text="Nessun prodotto in elaborazione, aggiungi tu il primo effettuando una prenotazione!"
                    img={ErrorIMG}
                    textCenter
                />
            )}

        </div>
    )
}

export default QueueListDialog
