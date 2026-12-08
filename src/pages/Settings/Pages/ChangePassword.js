import { useContext, useEffect, useState } from "react";
import { Link, useHistory, useLocation } from "react-router-dom";
import { APIContext } from "../../../contexts/APIContext";
import { UserContext } from "../../../contexts/UserContext";
import { setTitle } from "../../../assorted/setTitle";
import CardPage from "../../_pages_shared/CardPage";
import Main from "../../_pages_shared/Main.sc";
import Form from "../../_pages_shared/Form.sc";
import FormSection from "../../_pages_shared/FormSection.sc";
import ButtonContainer from "../../_pages_shared/ButtonContainer.sc";
import Button from "../../_pages_shared/Button.sc";
import InputField from "../../../components/InputField";
import FullWidthErrorMsg from "../../../components/FullWidthErrorMsg.sc";
import SettingsPageHeader from "../SharedComponents/SettingsPageHeader";

// The current password proves it's you, so no code by email is needed: some
// school mail servers never deliver our codes. Someone who has forgotten the
// current password goes through the reset flow instead.
export default function ChangePassword() {
  const api = useContext(APIContext);
  const history = useHistory();
  const { userDetails } = useContext(UserContext);
  const from = useLocation().state?.from;

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    setTitle("Change password");
  }, []);

  function change(e) {
    e.preventDefault();
    setErrorMessage("");
    if (!currentPassword || !newPassword) {
      setErrorMessage("Please enter your current and your new password.");
      return;
    }
    setIsBusy(true);
    api.changePassword(
      currentPassword,
      newPassword,
      () => history.push("/account_settings/profile_details", { passwordChanged: true, from }),
      (error) => {
        setIsBusy(false);
        setErrorMessage(error || "Something went wrong. Please try again.");
      },
    );
  }

  const forgotLink = (
    <Link to={{ pathname: "/reset_pass", state: { profileEmail: userDetails?.email } }}>
      Forgot it? Get a code by email
    </Link>
  );

  return (
    <CardPage layoutVariant={"card-under-menu"} isTransparent reducedPadding>
      <SettingsPageHeader title={"Change password"} redirectLink={"/account_settings/profile_details"} />
      <Main>
        <Form>
          {errorMessage && <FullWidthErrorMsg>{errorMessage}</FullWidthErrorMsg>}
          <FormSection>
            <InputField
              type={"password"}
              label={"Current password"}
              id={"current-password"}
              name={"current-password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete={"current-password"}
              helperText={forgotLink}
              autoFocus
            />
            <InputField
              type={"password"}
              label={"New password"}
              id={"new-password"}
              name={"new-password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete={"new-password"}
            />
          </FormSection>
          <ButtonContainer className={"adaptive-alignment-horizontal"}>
            <Button type={"submit"} onClick={change} disabled={isBusy}>
              {isBusy ? "Changing..." : "Change password"}
            </Button>
          </ButtonContainer>
        </Form>
      </Main>
    </CardPage>
  );
}
