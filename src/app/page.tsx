import LandingPage from "@/components/landing/LandingPage";
import { auth, getPendingStep } from "@/lib/auth";
import { redirect } from "next/navigation";

const Home = async () => {
    const session = await auth();
    const pendingStep = session?.user && getPendingStep(session.user);
    if (pendingStep) redirect(pendingStep);

    return <LandingPage />;
};

export default Home;
