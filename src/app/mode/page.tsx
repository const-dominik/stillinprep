import { redirect } from "next/navigation";

// The header links to both sections, so the old choice screen has no job left.
// The route stays for existing bookmarks.
const Page = () => redirect("/repertoire");

export default Page;
