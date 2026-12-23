import styles from "../lists/styles.module.scss";

const FakeRepertoireOption = ({ name }: { name: string }) => (
    <p className={styles["no-repertoires"]} role="status">
        Creating {name}...
    </p>
);

export default FakeRepertoireOption;
