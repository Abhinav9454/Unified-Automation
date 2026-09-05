import { Modal as AntModal, type ModalProps as AntModalProps } from "antd";

export type ModalProps = AntModalProps;

export function Modal(props: ModalProps) {
  return <AntModal {...props} />;
}
