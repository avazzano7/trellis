import re

ITEM = re.compile(r'<item title="([^"]*)">.*?</item>', re.DOTALL)
USE = re.compile(r'<use title="([^"]*)"\s*/?>')


def find_items(text):
    return {match[1]: match[0] for match in ITEM.finditer(text)}


async def fill_in_items(reply, items):
    """Swap each <use title="..."> in a streamed reply for the item an agent made."""
    waiting = ""
    async for text in reply:
        waiting += text
        ready, waiting = split_before_open_tag(waiting)
        if ready:
            yield USE.sub(lambda match: items.get(match[1], match[1]), ready)
    if waiting:
        yield waiting


def split_before_open_tag(text):
    start = text.rfind("<")
    if start == -1 or ">" in text[start:] or not "<use title=".startswith(text[start:][:11]):
        return text, ""
    return text[:start], text[start:]
