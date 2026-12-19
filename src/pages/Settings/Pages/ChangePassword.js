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
import strings from "../../../i18n/definitions";
import useFormField from "../../../hooks/useFormField";
import validateRules from "../../../assorted/validateRules";
import { MinimumLengthValidator, NonEmptyValidator } from "../../../utils/ValidatorRule/Validator";
import { MIN_PASSWORD_LENGTH } from "../../../appConstants";

// The current password proves it's you, so no code by email is needed: some
// school mail servers never deliver our codes. Someone who has forgotten the
// current password goes through the reset flow instead.
export default function ChangePassword() {
  const api = useContext(APIContext);
  const history = useHistory();
  const { userDetails } = useContext(UserContext);
  const from = useLocation().state?.from;

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword, validateNewPassword, isNewPasswordValid, newPasswordMsg] = useFormField("", [
    NonEmptyValidator("You must provide a new password."),
    MinimumLengthValidator(MIN_PASSWORD_LENGTH, strings.formatString(strings.passwordMustBeMsg, MIN_PASSWORD_LENGTH)),
  ]);
  // A typo here would lock out the very people this page is for: they can't
  // get a reset code by email.
  const [confirmedPassword, setConfirmedPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    setTitle("Change password");
  }, []);

  function change(e) {
    e.preventDefault();
    setErrorMessage("");
    if (!currentPassword) {
      setErrorMessage("Please enter your current password.");
      return;
    }
    if (!validateRules([validateNewPassword])) return;
    if (confirmedPassword !== newPassword) {
      setErrorMessage("The two new passwords are different.");
      return;
    }
    setIsBusy(true);
    api.changePassword(
      currentPassword,
      newPassword,
      () => history.push("/account_settings/profile_details", { passwordChanged: true, from }),
      (error) => {
        setIsBusy(false);
        // A network failure arrives as an Error object, not a message.
        setErrorMessage(typeof error === "string" && error ? error : "Something went wrong. Please try again.");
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
              label={strings.newPassword}
              id={"new-password"}
              name={"new-password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete={"new-password"}
              helperText={strings.passwordHelperText}
              isError={!isNewPasswordValid}
              errorMessage={newPasswordMsg}
            />
            <InputField
              type={"password"}
              label={strings.passwordConfirm}
              id={"confirm-new-password"}
              name={"confirm-new-password"}
              placeholder={strings.passwordConfirmPlaceholder}
              value={confirmedPassword}
              onChange={(e) => setConfirmedPassword(e.target.value)}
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
