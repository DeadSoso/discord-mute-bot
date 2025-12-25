const {
  Client,
  GatewayIntentBits,
  PermissionsBitField,
  SlashCommandBuilder,
  REST,
  Routes
} = require('discord.js');

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

client.once('ready', () => {
  console.log(`✅ Bot conectado como ${client.user.tag}`);
});

/* Slash commands */
const commands = [
  new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Silencia a un usuario (solo admin)')
    .addUserOption(option =>
      option.setName('usuario')
        .setDescription('Usuario a silenciar')
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option.setName('tiempo')
        .setDescription('Tiempo en minutos (por defecto 10)')
        .setRequired(false)
        .setMinValue(1)
        .setMaxValue(40320) // 28 días (límite de Discord)
    ),

  new SlashCommandBuilder()
    .setName('unmute')
    .setDescription('Quita el silencio a un usuario (solo admin)')
    .addUserOption(option =>
      option.setName('usuario')
        .setDescription('Usuario a desmutear')
        .setRequired(true)
    )
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(TOKEN);

(async () => {
  try {
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands }
    );
    console.log('✅ Comandos registrados');
  } catch (error) {
    console.error(error);
  }
})();

/* Interactions */
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  // 🔐 Verificar ADMIN
  if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    return interaction.reply({
      content: '❌ Solo administradores pueden usar este comando',
      ephemeral: true
    });
  }

  const user = interaction.options.getUser('usuario');
  const member = await interaction.guild.members.fetch(user.id);

  try {
    if (interaction.commandName === 'mute') {
      // ⏱️ Tiempo configurable
      const minutos = interaction.options.getInteger('tiempo') ?? 10;
      const duration = minutos * 60 * 1000;

      await member.timeout(duration, `Mute aplicado por ${interaction.user.tag}`);

      return interaction.reply(
        `🔇 **${user.tag}** fue silenciado por **${minutos} minuto(s)**`
      );
    }

    if (interaction.commandName === 'unmute') {
      await member.timeout(null);
      return interaction.reply(
        `🔊 **${user.tag}** ya no está silenciado`
      );
    }
  } catch (error) {
    console.error(error);
    interaction.reply({
      content: '❌ No se pudo ejecutar el comando',
      ephemeral: true
    });
  }
});

client.login(TOKEN);
