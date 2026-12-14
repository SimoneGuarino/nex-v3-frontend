import { Fade, Skeleton, Stack } from "@mui/material";
import MinLoader from "../../minLoader";


export const LoadScreen: React.FC<{}> = () => {

    return <Fade in={true}><Stack className="h-full w-full flex items-center justify-center" alignItems='center' justifyContent='center'>
        <Skeleton height={'100%'} sx={{
            borderRadius: 0, width: '100%',
            backgroundColor: "var(--nex-color-disabled-bg)"
        }} variant="rounded" />
        <MinLoader sx={{ width: 25, height: 25, position: 'absolute' }} />
    </Stack></Fade>
};