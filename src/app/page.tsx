import LandingPage from "@/components/landing/LandingPage";
import { auth, getPendingStep } from "@/lib/auth";
import { redirect } from "next/navigation";

const Home = async () => {
    const session = await auth();
    if (session?.user) {
        redirect(getPendingStep(session.user) ?? "/repertoire");
    }

    return <LandingPage />;
};

export default Home;
