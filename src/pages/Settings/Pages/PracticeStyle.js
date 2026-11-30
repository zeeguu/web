import { useEffect } from "react";
import CardPage from "../../_pages_shared/CardPage";
import Main from "../../_pages_shared/Main.sc";
import SettingsPageHeader from "../SharedComponents/SettingsPageHeader";
import { setTitle } from "../../../assorted/setTitle";
import PracticeStyleOptions from "./PracticeStyleOptions";

const PAGE_TITLE = "Practice style";

export default function PracticeStyle() {
  useEffect(() => {
    setTitle(PAGE_TITLE);
  }, []);

  return (
    <CardPage layoutVariant={"card-under-menu"} isTransparent reducedPadding>
      <SettingsPageHeader title={PAGE_TITLE} />
      <Main>
        <PracticeStyleOptions />
      </Main>
    </CardPage>
  );
}
