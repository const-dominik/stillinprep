import { SmallInfoPage } from "@/components/utils/Utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found" };

const NotFound = () => (
    <SmallInfoPage title="Page not found">
        Nothing is at this address. The link may be old or mistyped.
    </SmallInfoPage>
);

export default NotFound;
