"""The rest of Dhaka: areas and blocks as in packages/contracts src/areas.ts. Centres are approximate."""

from django.contrib.gis.geos import Point
from django.db import migrations
from django.db.backends.base.schema import BaseDatabaseSchemaEditor
from django.db.migrations.state import StateApps

AREAS = [
    ("dhanmondi", "ধানমন্ডি", "Dhanmondi"),
    ("mohammadpur", "মোহাম্মদপুর", "Mohammadpur"),
    ("mirpur", "মিরপুর", "Mirpur"),
    ("uttara", "উত্তরা", "Uttara"),
    ("bashundhara", "বসুন্ধরা", "Bashundhara"),
    ("badda", "বাড্ডা", "Badda"),
    ("gulshan", "গুলশান", "Gulshan"),
    ("banani", "বনানী", "Banani"),
    ("mohakhali", "মহাখালী", "Mohakhali"),
    ("farmgate", "ফার্মগেট", "Farmgate"),
    ("moghbazar", "মগবাজার", "Moghbazar"),
    ("malibagh", "মালিবাগ", "Malibagh"),
    ("khilgaon", "খিলগাঁও", "Khilgaon"),
    ("motijheel", "মতিঝিল", "Motijheel"),
    ("azimpur", "আজিমপুর", "Azimpur"),
    ("old-dhaka", "পুরান ঢাকা", "Old Dhaka"),
    ("jatrabari", "যাত্রাবাড়ী", "Jatrabari"),
    ("khilkhet", "খিলক্ষেত", "Khilkhet"),
]

BLOCKS = [
    ("dhanmondi", "dhanmondi", "ধানমন্ডি", "Dhanmondi", 90.3746, 23.7479),
    ("dhanmondi-27", "dhanmondi", "ধানমন্ডি ২৭", "Dhanmondi 27", 90.3714, 23.7541),
    ("jigatola", "dhanmondi", "জিগাতলা", "Jigatola", 90.372, 23.7403),
    ("kalabagan", "dhanmondi", "কলাবাগান", "Kalabagan", 90.3832, 23.7471),
    ("mohammadpur", "mohammadpur", "মোহাম্মদপুর", "Mohammadpur", 90.3632, 23.7637),
    ("lalmatia", "mohammadpur", "লালমাটিয়া", "Lalmatia", 90.3685, 23.7558),
    ("adabor", "mohammadpur", "আদাবর", "Adabor", 90.3543, 23.7708),
    ("shyamoli", "mohammadpur", "শ্যামলী", "Shyamoli", 90.3654, 23.7744),
    ("mirpur-1", "mirpur", "মিরপুর ১", "Mirpur 1", 90.3523, 23.8019),
    ("mirpur-2", "mirpur", "মিরপুর ২", "Mirpur 2", 90.3585, 23.805),
    ("mirpur-10", "mirpur", "মিরপুর ১০", "Mirpur 10", 90.3683, 23.8084),
    ("mirpur-11", "mirpur", "মিরপুর ১১", "Mirpur 11", 90.3721, 23.8179),
    ("pallabi", "mirpur", "পল্লবী", "Pallabi", 90.358, 23.825),
    ("kazipara", "mirpur", "কাজীপাড়া", "Kazipara", 90.3726, 23.7992),
    ("shewrapara", "mirpur", "শেওড়াপাড়া", "Shewrapara", 90.3752, 23.7924),
    ("uttara-4", "uttara", "উত্তরা সেক্টর ৪", "Uttara Sector 4", 90.4013, 23.8597),
    ("uttara-7", "uttara", "উত্তরা সেক্টর ৭", "Uttara Sector 7", 90.3967, 23.8748),
    ("uttara-11", "uttara", "উত্তরা সেক্টর ১১", "Uttara Sector 11", 90.3883, 23.8737),
    ("uttara-14", "uttara", "উত্তরা সেক্টর ১৪", "Uttara Sector 14", 90.3829, 23.8681),
    ("bashundhara", "bashundhara", "বসুন্ধরা আবাসিক", "Bashundhara R/A", 90.4368, 23.8189),
    ("kuril", "bashundhara", "কুড়িল", "Kuril", 90.4221, 23.8181),
    ("nadda", "bashundhara", "নদ্দা", "Nadda", 90.4195, 23.8104),
    ("meradia", "banasree", "মেরাদিয়া", "Meradia", 90.4365, 23.7557),
    ("north-badda", "badda", "উত্তর বাড্ডা", "North Badda", 90.4279, 23.7854),
    ("merul-badda", "badda", "মেরুল বাড্ডা", "Merul Badda", 90.4261, 23.7722),
    ("vatara", "badda", "ভাটারা", "Vatara", 90.4246, 23.7986),
    ("gulshan-1", "gulshan", "গুলশান ১", "Gulshan 1", 90.4154, 23.78),
    ("gulshan-2", "gulshan", "গুলশান ২", "Gulshan 2", 90.4137, 23.7947),
    ("baridhara", "gulshan", "বারিধারা", "Baridhara", 90.4203, 23.8034),
    ("banani", "banani", "বনানী", "Banani", 90.4077, 23.7903),
    ("mohakhali", "mohakhali", "মহাখালী", "Mohakhali", 90.4046, 23.7795),
    ("niketan", "mohakhali", "নিকেতন", "Niketan", 90.4098, 23.7733),
    ("farmgate", "farmgate", "ফার্মগেট", "Farmgate", 90.3871, 23.759),
    ("tejgaon", "farmgate", "তেজগাঁও", "Tejgaon", 90.3913, 23.7628),
    ("green-road", "farmgate", "গ্রিন রোড", "Green Road", 90.3887, 23.7545),
    ("moghbazar", "moghbazar", "মগবাজার", "Moghbazar", 90.4057, 23.7492),
    ("eskaton", "moghbazar", "ইস্কাটন", "Eskaton", 90.3994, 23.7457),
    ("malibagh", "malibagh", "মালিবাগ", "Malibagh", 90.4138, 23.7471),
    ("shantinagar", "malibagh", "শান্তিনগর", "Shantinagar", 90.4139, 23.7385),
    ("khilgaon", "khilgaon", "খিলগাঁও", "Khilgaon", 90.4233, 23.7507),
    ("basabo", "khilgaon", "বাসাবো", "Basabo", 90.4319, 23.7415),
    ("motijheel", "motijheel", "মতিঝিল", "Motijheel", 90.4212, 23.7273),
    ("arambagh", "motijheel", "আরামবাগ", "Arambagh", 90.4198, 23.7308),
    ("azimpur", "azimpur", "আজিমপুর", "Azimpur", 90.3835, 23.7253),
    ("lalbagh", "azimpur", "লালবাগ", "Lalbagh", 90.3882, 23.7188),
    ("wari", "old-dhaka", "ওয়ারী", "Wari", 90.4154, 23.7187),
    ("gendaria", "old-dhaka", "গেন্ডারিয়া", "Gendaria", 90.4241, 23.7029),
    ("jatrabari", "jatrabari", "যাত্রাবাড়ী", "Jatrabari", 90.4338, 23.7094),
    ("khilkhet", "khilkhet", "খিলক্ষেত", "Khilkhet", 90.4248, 23.8317),
    ("nikunja", "khilkhet", "নিকুঞ্জ", "Nikunja", 90.4172, 23.8323),
]


def add(apps: StateApps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    area_model = apps.get_model("geo", "Area")
    block_model = apps.get_model("geo", "Block")
    for slug, name_bn, name_en in AREAS:
        area_model.objects.update_or_create(
            slug=slug, defaults={"name_bn": name_bn, "name_en": name_en}
        )
    for slug, area, name_bn, name_en, lng, lat in BLOCKS:
        block_model.objects.update_or_create(
            slug=slug,
            defaults={
                "area_id": area,
                "name_bn": name_bn,
                "name_en": name_en,
                "center": Point(lng, lat, srid=4326),
            },
        )


def remove(apps: StateApps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    apps.get_model("geo", "Block").objects.filter(slug__in=[b[0] for b in BLOCKS]).delete()
    apps.get_model("geo", "Area").objects.filter(slug__in=[a[0] for a in AREAS]).delete()


class Migration(migrations.Migration):
    dependencies = [("geo", "0002_pilot_areas")]
    operations = [migrations.RunPython(add, remove)]
