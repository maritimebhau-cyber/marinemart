import Homepage from "./component/Home/Home";
import Footer from "./component/Footer/Footer";
import { readContent } from "./lib/maritimeContent";

export const dynamic = "force-dynamic";

export default async function Page() {
  return (
    <>
      <Homepage content={await readContent()} />
      <Footer />
    </>
  );
}
