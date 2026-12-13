export function LockInteractions() {
    return (
        <div
            aria-hidden="true"
            style={{
                position: "absolute",
                inset: 0,
                zIndex: 9998,
                pointerEvents: "auto",
            }}
            onClickCapture={(e) => e.stopPropagation()}
            className="w-full"
        />
    )
}

export default LockInteractions
