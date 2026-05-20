import traceback
from app.engine import get_technical_indicators

try:
    print("Testing get_technical_indicators('RELIANCE')...")
    ti = get_technical_indicators("RELIANCE")
    print("Success:")
    print("RSI:", ti.rsi)
    print("MA50:", ti.ma_50)
    print("MA200:", ti.ma_200)
    print("Vol Change:", ti.volume_change)
except Exception as e:
    print("Error in get_technical_indicators:")
    traceback.print_exc()
