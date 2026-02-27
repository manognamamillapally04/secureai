import traceback
import sys
import asyncio
sys.path.append('backend')
from main import redact_file

async def test():
    try:
        class DummyFile:
            def __init__(self, c):
                self.c = c
                self.filename = 'secret.txt'
            async def read(self):
                return self.c
        await redact_file(DummyFile(open('secret.txt', 'rb').read()), redact_style='MASKED')
    except Exception as e:
        traceback.print_exc()

asyncio.run(test())
