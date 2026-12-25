package dev.paperstage.life;

/** Ví tiền của nhân vật (nghìn đồng): donate lúc lên sóng thì vào, đặt món thì ra. */
public final class Wallet {
    private int balance;

    public int balance() { return balance; }

    public void reset(int amount) { balance = amount; }

    public void earn(int amount) { balance += amount; }

    /** Trừ tiền nếu đủ; không đủ thì giữ nguyên và trả về false. */
    public boolean spend(int amount) {
        if (amount > balance) return false;
        balance -= amount;
        return true;
    }
}
