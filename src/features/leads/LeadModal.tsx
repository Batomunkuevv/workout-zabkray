"use client";

import { FormEvent, useEffect, useId, useState } from "react";
import Link from "next/link";
import { IMaskInput } from "react-imask";

import { MAX_LEAD_COMMENT_LENGTH, MAX_LEAD_NAME_LENGTH } from "@entities/leads";
import { LEGAL_HREFS } from "@entities/legal";
import { submitLead } from "@features/leads/submitLead";
import { Button, Checkbox, Input, Modal, Textarea, Typography } from "@shared/ui";

import styles from "./LeadModal.module.scss";
import successStyles from "./LeadSuccessModal.module.scss";

type LeadModalProps = {
    isOpen: boolean;
    onClose: () => void;
};

type FormErrors = {
    name?: string;
    phone?: string;
    consent?: string;
    form?: string;
};

type FormStatus = "idle" | "submitting" | "error";

const phonePattern = /^\+7 \([0-9]{3}\) [0-9]{3} [0-9]{2}-[0-9]{2}$/;

export const LeadModal = ({ isOpen, onClose }: LeadModalProps) => {
    const formId = useId();
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [comment, setComment] = useState("");
    const [consent, setConsent] = useState(false);
    const [errors, setErrors] = useState<FormErrors>({});
    const [status, setStatus] = useState<FormStatus>("idle");
    const [isSuccess, setIsSuccess] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        setName("");
        setPhone("");
        setComment("");
        setConsent(false);
        setErrors({});
        setStatus("idle");
        setIsSuccess(false);
    }, [isOpen]);

    const validate = (): FormErrors => {
        const nextErrors: FormErrors = {};
        const trimmedName = name.trim();
        const trimmedPhone = phone.trim();

        if (!trimmedName) {
            nextErrors.name = "Укажите имя";
        } else if (trimmedName.length > MAX_LEAD_NAME_LENGTH) {
            nextErrors.name = "Слишком длинное имя";
        }

        if (!trimmedPhone) {
            nextErrors.phone = "Укажите телефон";
        } else if (!phonePattern.test(trimmedPhone)) {
            nextErrors.phone = "Проверьте номер телефона";
        }

        if (!consent) {
            nextErrors.consent = "Нужно согласие на обработку данных";
        }

        return nextErrors;
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const nextErrors = validate();
        setErrors(nextErrors);

        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        setStatus("submitting");

        const result = await submitLead({
            name: name.trim(),
            phone: phone.trim(),
            comment: comment.trim() || undefined,
        });

        if (!result.ok) {
            setStatus("error");
            setErrors({ form: "Не удалось отправить. Попробуйте ещё раз." });
            return;
        }

        setIsSuccess(true);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            align={isSuccess ? "center" : "start"}
            title={isSuccess ? "Заявка ушла" : "Запись на тренировку"}
            description={
                isSuccess
                    ? "Свяжемся в ближайшее время и расскажем, с чего начать."
                    : "Оставьте контакты — перезвоним и подберём группу."
            }
            panelClassName={isSuccess ? successStyles.panel : styles.panel}
        >
            {isSuccess ? (
                <Button type="button" tone="dark" className={successStyles.closeButton} onClick={onClose}>
                    Закрыть
                </Button>
            ) : (
                <form id={formId} className={styles.form} onSubmit={handleSubmit} noValidate>
                    <Input
                        id={`${formId}-name`}
                        label="Имя"
                        name="name"
                        autoComplete="name"
                        placeholder="Как к вам обращаться"
                        value={name}
                        maxLength={MAX_LEAD_NAME_LENGTH}
                        error={errors.name}
                        onChange={(event) => setName(event.target.value)}
                    />

                    <Input
                        id={`${formId}-phone`}
                        label="Телефон"
                        name="phone"
                        type="text"
                        autoComplete="tel"
                        inputMode="tel"
                        placeholder="+7 (914) 497 94-71"
                        error={errors.phone}
                        renderControl={({ value: _value, ...controlProps }) => (
                            <IMaskInput
                                {...controlProps}
                                mask="+{7} (000) 000 00-00"
                                value={phone}
                                onAccept={setPhone}
                                prepare={(value, masked) => {
                                    const digits = value.replace(/\D/g, "");
                                    return !masked.value && (digits === "8" || /^8\d{10}$/.test(digits))
                                        ? "7" + digits.slice(1)
                                        : value;
                                }}
                            />
                        )}
                    />

                    <Textarea
                        id={`${formId}-comment`}
                        label="Комментарий"
                        name="comment"
                        placeholder="Удобное время, опыт, вопросы"
                        value={comment}
                        maxLength={MAX_LEAD_COMMENT_LENGTH}
                        rows={4}
                        onChange={(event) => setComment(event.target.value)}
                    />

                    <Checkbox
                        id={`${formId}-consent`}
                        name="consent"
                        checked={consent}
                        error={errors.consent}
                        onChange={(event) => setConsent(event.target.checked)}
                        label={
                            <>
                                Согласен с{" "}
                                <Link
                                    href={LEGAL_HREFS.privacyPolicy}
                                    className={styles.policyLink}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onClose();
                                    }}
                                >
                                    политикой конфиденциальности
                                </Link>{" "}
                                и{" "}
                                <Link
                                    href={LEGAL_HREFS.personalData}
                                    className={styles.policyLink}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onClose();
                                    }}
                                >
                                    обработкой персональных данных
                                </Link>
                            </>
                        }
                    />

                    {errors.form ? (
                        <Typography as="p" variant="caption" className={styles.formError} role="alert">
                            {errors.form}
                        </Typography>
                    ) : null}

                    <Button
                        type="submit"
                        tone="dark"
                        className={styles.submit}
                        isLoading={status === "submitting"}
                        disabled={status === "submitting"}
                    >
                        {status === "submitting" ? "Отправляем…" : "Отправить заявку"}
                    </Button>
                </form>
            )}
        </Modal>
    );
};
