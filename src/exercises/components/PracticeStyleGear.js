import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import Modal from "../../components/modal_shared/Modal";
import Header from "../../components/modal_shared/Header.sc";
import ModalTitle from "../../components/modal_shared/ModalTitle.sc";
import PracticeStyleOptions from "../../pages/Settings/Pages/PracticeStyleOptions";
import * as s from "../exerciseTypes/Exercise.sc";

// The gear in the card's top-left corner, across from the Report flag. It
// opens the practice style over the session rather than navigating to
// Settings, which would end the session; a change applies from the next
// exercise (see rebuildRemainingSession).
export default function PracticeStyleGear({ open, onOpen, onClose }) {
  return (
    <>
      <s.CornerIcons $left>
        <s.CornerIconButton
          type="button"
          aria-label="Practice style"
          title="Practice style"
          onClick={onOpen}
        >
          <SettingsOutlinedIcon fontSize="small" />
        </s.CornerIconButton>
      </s.CornerIcons>
      <Modal
        open={open}
        onClose={onClose}
        bottomSheetOnMobile
        animateIn
        wrapperBackgroundColor="var(--bg-primary)"
      >
        <Header>
          <ModalTitle>Practice style</ModalTitle>
        </Header>
        <PracticeStyleOptions />
      </Modal>
    </>
  );
}
